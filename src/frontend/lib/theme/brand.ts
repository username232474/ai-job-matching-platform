/** FRONTEND — Shared brand tokens for MUI sx props and marketing copy */

export const BRAND = {
  name: 'TalentIQ',
  tagline: 'AI Employment Intelligence',
  short: 'Semantic matching · Explainable AI · Hiring analytics',
} as const;

// ─── TalentIQ Brand Palette ─────────────────────────────────────────────────
//
// Design direction: "Warm Professional" — serious enough for enterprise hiring,
// warm enough to feel human. Inspired by Lever, Notion, and Linear's palettes.
//
// Primary  — rich indigo-blue  (distinct, not the generic ChatGPT sky-blue)
// Amber    — warm gold accent  (used for CTAs, highlights, progress)
// Neutrals — warm slate tones  (not cold blue-grays)

export const BRAND_PRIMARY   = '#1B4FDB';  // indigo-700  — confident, distinct
export const BRAND_SECONDARY = '#2563EB';  // indigo-600  — slightly lighter variant
export const BRAND_AMBER     = '#D97706';  // amber-600   — warm CTA accent
export const BRAND_TEAL      = '#0F766E';  // teal-700    — reserved for success/match scores

// Warm neutral scale (replaces cold slate)
export const NEUTRAL_50  = '#FAFAF9';  // warm white  — page background
export const NEUTRAL_100 = '#F5F5F4';  // section fill
export const NEUTRAL_200 = '#E7E5E4';  // dividers
export const NEUTRAL_500 = '#78716C';  // muted text
export const NEUTRAL_700 = '#44403C';  // body text
export const NEUTRAL_900 = '#1C1917';  // headings

// Main action gradient — deep indigo, directional depth
export const brandGradient =
  'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)';

// Soft tinted background for feature cards/sections
export const brandGradientSoft =
  'linear-gradient(135deg, rgba(27,79,219,0.06) 0%, rgba(37,99,235,0.04) 100%)';

// Dark hero background — landing page only (deep navy, warm undertone)
export const heroBackground =
  'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)';
