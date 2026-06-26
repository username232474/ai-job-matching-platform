/** FRONTEND — Shared brand tokens for MUI sx props and marketing copy */

export const BRAND = {
  name: 'TalentIQ',
  tagline: 'AI Employment Intelligence',
  short: 'Semantic matching · Explainable AI · Hiring analytics',
} as const;

// Primary brand color — used for buttons, links, accents across all pages
export const BRAND_PRIMARY   = '#4f46e5';
export const BRAND_SECONDARY = '#7c3aed';
export const BRAND_TEAL      = '#0d9488';

// Main action gradient — use this everywhere instead of ad-hoc gradients
export const brandGradient =
  'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)';

// Soft tinted background for cards/sections
export const brandGradientSoft =
  'linear-gradient(135deg, rgba(79,70,229,0.07) 0%, rgba(124,58,237,0.05) 100%)';

// Dark hero background — landing page only
export const heroBackground =
  'linear-gradient(135deg, #0f0c29 0%, #1a1040 40%, #0c1a2e 100%)';
