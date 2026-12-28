const EXTERNAL_METRICS_URL = 'https://www.gaavconnect.in/api/external-metrics/fitledger';

/**
 * Fire-and-forget client analytics beacon for FitLedger -> GaavConnect metrics.
 * Never throws or blocks user actions and sends zero PII.
 */
export function trackFitLedgerMetric(action = 'view') {
  if (typeof window === 'undefined') return;
  try {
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
  } catch {
    // Ignore analytics errors so app interactions are never impacted.
  }
}
