/**
 * Synonym map for common tech terms used in job search.
 * Keys are canonical terms; values are alternate spellings/abbreviations.
 */
const SYNONYMS: Record<string, string[]> = {
  javascript: ['js', 'ecmascript'],
  typescript: ['ts'],
  react: ['reactjs', 'react.js'],
  node: ['nodejs', 'node.js'],
  postgres: ['postgresql', 'pg'],
  python: ['py'],
  'machine learning': ['ml'],
  'artificial intelligence': ['ai'],
  kubernetes: ['k8s'],
  docker: ['containerization', 'containers'],
  graphql: ['gql'],
  mongodb: ['mongo'],
  elasticsearch: ['elastic', 'es'],
  'continuous integration': ['ci', 'ci/cd'],
  'continuous deployment': ['cd', 'ci/cd'],
  'amazon web services': ['aws'],
  'google cloud platform': ['gcp'],
  'microsoft azure': ['azure'],
  vue: ['vuejs', 'vue.js'],
  angular: ['angularjs'],
  'next.js': ['nextjs', 'next'],
  'tailwind css': ['tailwind'],
  'rest api': ['restful', 'rest'],
};

/**
 * Build a reverse lookup: alias → canonical term.
 */
const ALIAS_TO_CANONICAL: Record<string, string> = {};
for (const [canonical, aliases] of Object.entries(SYNONYMS)) {
  for (const alias of aliases) {
    ALIAS_TO_CANONICAL[alias.toLowerCase()] = canonical;
  }
}

/**
 * Expand a search query by appending synonyms for any recognized terms.
 *
 * e.g. "react developer" → "react reactjs react.js developer"
 */
export function expandQuery(query: string): string {
  if (!query.trim()) return query;

  const lower = query.toLowerCase();
  const extra: string[] = [];

  // Check multi-word canonical terms first (longest match wins)
  for (const [canonical, aliases] of Object.entries(SYNONYMS)) {
    if (lower.includes(canonical)) {
      for (const alias of aliases) {
        if (!lower.includes(alias)) {
          extra.push(alias);
        }
      }
    }
  }

  // Check if any word in the query is an alias → add canonical + other aliases
  const words = lower.split(/\s+/);
  for (const word of words) {
    const canonical = ALIAS_TO_CANONICAL[word];
    if (canonical) {
      if (!lower.includes(canonical)) {
        extra.push(canonical);
      }
      const siblings = SYNONYMS[canonical] ?? [];
      for (const sibling of siblings) {
        if (sibling !== word && !lower.includes(sibling)) {
          extra.push(sibling);
        }
      }
    }
  }

  if (extra.length === 0) return query;
  return `${query} ${extra.join(' ')}`;
}
