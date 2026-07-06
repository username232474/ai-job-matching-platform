export const runtime = 'nodejs';

/**
 * GET /api/search
 *
 * Unified search entry-point. Delegates to semantic search when a query
 * is supplied, with keyword fallback and hybrid scoring.
 * Supports the same query params as /api/search/semantic.
 */
export { GET } from './semantic/route';
