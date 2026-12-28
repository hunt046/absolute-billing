'use client';

import { hasClubFeature } from '@/lib/feature-modules';

/**
 * Declarative UI gate for optional per-club add-on features.
 * Keeps disabled modules cleanly out of the DOM for gyms that don't have them enabled.
 */
export function FeatureGate({ club, feature, fallback = null, children }) {
  if (!hasClubFeature(club, feature)) {
    return fallback;
  }
  return children;
}

export function useClubFeature(club, feature) {
  return hasClubFeature(club, feature);
}
