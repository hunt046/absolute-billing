/**
 * Modular Add-On Feature Registry (FitLedger)
 * ------------------------------------------
 * Existing core modules (Dashboard, Members, PT 50/50 Split, Trainers,
 * Inquiries, 1-Day Pass, Expenses, WhatsApp/PDF Bills, Excel Reports, Users)
 * stay COMMON and ALWAYS ACTIVE for every gym.
 *
 * Every NEW custom or optional module added from today onward should be
 * registered here. By default (`defaultEnabled: false`), new modules stay
 * hidden across all gyms until Platform Super Admin toggles them ON for a
 * specific club inside `/superadmin`.
 *
 * How to plug in a future module (3 steps):
 *  1. Add `{ key, name, tag, category, description, defaultEnabled: false }`
 *     to `FEATURE_MODULES` below.
 *  2. Protect API routes with `const guard = await requireClubFeature('myKey'); if (guard.error) return guard.error;`
 *  3. Wrap UI sections/tabs with `<FeatureGate club={club} feature="myKey">...</FeatureGate>`.
 */
export const FEATURE_MODULES = [
  {
    key: 'promoOffers',
    name: 'Promotional Offers & Cashback',
    tag: 'Custom Add-On',
    category: 'Growth & Offers',
    description:
      'Create bonus free-month packages (+1/+2/+3 months free) & attendance cashback challenges with daily check-in tracking and cashback settlement.',
    defaultEnabled: false
  }
];

export const FEATURE_MODULE_KEYS = new Set(FEATURE_MODULES.map((m) => m.key));

/**
 * Returns the baseline feature-flag map built from registry defaults.
 */
export function getDefaultClubFeatures() {
  const defaults = {};
  for (const mod of FEATURE_MODULES) {
    defaults[mod.key] = Boolean(mod.defaultEnabled);
  }
  return defaults;
}

/**
 * Coerces stored/incoming feature flags to strict booleans merged with defaults.
 */
export function normalizeClubFeatures(raw) {
  const out = getDefaultClubFeatures();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (!key) continue;
      out[key] = Boolean(val);
    }
  }
  return out;
}

/**
 * Returns whether an add-on feature is enabled for a club.
 * Unknown or unset flags evaluate to `false` unless `defaultEnabled: true`.
 */
export function hasClubFeature(club, featureKey) {
  if (!featureKey) return false;
  if (club?.features && typeof club.features === 'object' && featureKey in club.features) {
    return Boolean(club.features[featureKey]);
  }
  const mod = FEATURE_MODULES.find((m) => m.key === featureKey);
  return Boolean(mod?.defaultEnabled);
}

/**
 * Counts how many registered add-on modules are currently enabled on a club.
 */
export function countEnabledClubFeatures(club) {
  let count = 0;
  for (const mod of FEATURE_MODULES) {
    if (hasClubFeature(club, mod.key)) count += 1;
  }
  return count;
}
