/** FRONTEND — Shared brand tokens for MUI sx props and marketing copy */

export const BRAND = {
  name: 'TalentIQ',
  tagline: 'AI Employment Intelligence',
  short: 'Semantic matching · Explainable AI · Hiring analytics',
} as const;

// Primary brand color — deep ocean blue, professional and distinct
export const BRAND_PRIMARY   = '#0369a1';  // sky-700
export const BRAND_SECONDARY = '#0284c7';  // sky-600
export const BRAND_TEAL      = '#0d9488';  // teal-600 (kept for profile accents)

// Main action gradient — blue to cyan, clean and modern
export const brandGradient =
  'linear-gradient(135deg, #0369a1 0%, #0ea5e9 100%)';

// Soft tinted background for cards/sections
export const brandGradientSoft =
  'linear-gradient(135deg, rgba(3,105,161,0.07) 0%, rgba(14,165,233,0.05) 100%)';

// Dark hero background — landing page only
export const heroBackground =
  'linear-gradient(135deg, #0c1a2e 0%, #0f2744 40%, #0c1a2e 100%)';
