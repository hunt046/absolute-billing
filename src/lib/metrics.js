const EXTERNAL_METRICS_URL = 'https://www.gaavconnect.in/api/external-metrics/fitledger';

const BOT_UA_RE = /bot|crawl|spider|slurp|mediapartners|lighthouse|pagespeed|headlesschrome|phantomjs/i;
const SESSION_ONCE_ACTIONS = new Set(['view', 'demo', 'pricing_click']);
const memorySent = new Set();

function isTrackableBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const host = String(window.location?.hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) {
    return false;
  }

  if (typeof document !== 'undefined' && document.visibilityState === 'prerender') {
    return false;
  }

  const ua = String(navigator.userAgent || '');
  if (navigator.webdriver || BOT_UA_RE.test(ua)) {
    return false;
  }

  return true;
}

function alreadySentThisSession(action) {
  if (!SESSION_ONCE_ACTIONS.has(action)) return false;
  if (memorySent.has(action)) return true;
  try {
    const key = `fitledger_m_${action}`;
    if (window.sessionStorage?.getItem(key)) {
      memorySent.add(action);
      return true;
    }
    window.sessionStorage?.setItem(key, '1');
  } catch {
    // Fallback to in-memory set if sessionStorage is restricted.
  }
  memorySent.add(action);
  return false;
}

/**
 * Production-grade client analytics beacon for FitLedger -> GaavConnect metrics.
 * - Zero FitLedger serverless CPU usage (runs purely client-side, never retried).
 * - Protects GaavConnect Vercel quota by ignoring bots/crawlers, prerenders, localhost,
 *   and deduplicating view/demo/pricing_click events to max once per browser session.
 * - Sends zero PII and silently ignores offline/ad-blocker failures.
 */
export function trackFitLedgerMetric(action = 'view') {
  try {
    if (!isTrackableBrowser()) return false;
    if (alreadySentThisSession(action)) return false;

    const timezone =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        : '';

    fetch(EXTERNAL_METRICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        action,
        path: window.location.pathname,
        referrer: document.referrer || '',
        timezone
      })
    }).catch(() => {});

    return true;
  } catch {
    return false;
  }
}
