/**
 * Product features that are built but not offered yet.
 * Student jobs (offers + work-hours tracker) will become a premium feature: hidden until then.
 * Turn it on locally with VITE_ENABLE_JOBS=true in .env.
 */
export const FEATURES = {
  jobs: import.meta.env.VITE_ENABLE_JOBS === 'true',
} as const;
