/** FRONTEND — Shared brand tokens for MUI sx props and marketing copy */

export const BRAND = {
  name: 'TalentIQ',
  tagline: 'AI Employment Intelligence',
  short: 'Semantic matching · Explainable AI · Hiring analytics',
} as const;

// ─── TalentIQ Brand Palette ─────────────────────────────────────────────────
export const BRAND_PRIMARY   = '#1B4FDB';  // indigo-700
export const BRAND_SECONDARY = '#2563EB';  // indigo-600
export const BRAND_AMBER     = '#D97706';  // amber-600
export const BRAND_TEAL      = '#0F766E';  // teal-700 — success/match scores

// Warm neutral scale
export const NEUTRAL_50  = '#FAFAF9';
export const NEUTRAL_100 = '#F5F5F4';
export const NEUTRAL_200 = '#E7E5E4';
export const NEUTRAL_500 = '#78716C';
export const NEUTRAL_700 = '#44403C';
export const NEUTRAL_900 = '#1C1917';

// Gradients
export const brandGradient     = 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)';
export const brandGradientSoft = 'linear-gradient(135deg, rgba(27,79,219,0.06) 0%, rgba(37,99,235,0.04) 100%)';
export const heroBackground    = 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)';

// ─── Semantic Status Colors ──────────────────────────────────────────────────
// Use these instead of hardcoded Tailwind greens scattered across the app

export const STATUS_SUCCESS = '#0F766E';  // teal-700 — matches BRAND_TEAL
export const STATUS_WARNING = '#D97706';  // amber-600 — matches BRAND_AMBER
export const STATUS_ERROR   = '#DC2626';  // red-600
export const STATUS_INFO    = '#2563EB';  // indigo-600

// ─── Match Score Colors ──────────────────────────────────────────────────────
export function matchScoreColor(score: number): string {
  if (score >= 80) return '#0F766E';   // excellent — brand teal
  if (score >= 60) return '#D97706';   // good — brand amber
  return '#DC2626';                     // low — red
}

// ─── Application Pipeline Colors ────────────────────────────────────────────
// Single source of truth — used in employer dashboard, pipeline page, etc.
export const PIPELINE_COLORS: Record<string, string> = {
  applied:     '#2563EB',  // blue
  reviewed:    '#D97706',  // amber
  shortlisted: '#6366F1',  // indigo
  hired:       '#0F766E',  // teal
  rejected:    '#DC2626',  // red
};

export const PIPELINE_LABELS: Record<string, string> = {
  applied:     'Applied',
  reviewed:    'Reviewed',
  shortlisted: 'Shortlisted',
  hired:       'Hired',
  rejected:    'Rejected',
};
