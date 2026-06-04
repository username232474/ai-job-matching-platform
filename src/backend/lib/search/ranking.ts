import { cosineSimilarity } from '@backend/lib/matching/similarity';

export function tokenizeQuery(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[\s\W]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function keywordScore(query: string, haystack: string): number {
  const terms = tokenizeQuery(query);
  if (terms.length === 0) return 0;
  const text = haystack.toLowerCase();
  let hits = 0;
  for (const t of terms) {
    if (t.length < 2) continue;
    if (text.includes(t)) hits += 1;
  }
  return Math.min(1, hits / Math.max(1, terms.length));
}

export function semanticScore(profileEmbedding: number[] | null, jobEmbedding: number[] | null): number {
  if (!profileEmbedding || !jobEmbedding) return 0;
  // cosineSimilarity returns [-1..1] in general; clamp to [0..1] for scoring
  const sim = cosineSimilarity(profileEmbedding, jobEmbedding);
  return Math.min(1, Math.max(0, sim));
}

export function hybridScore(params: {
  semantic: number;
  keyword: number;
  behavioral?: number;
  weights?: { semantic: number; keyword: number; behavioral: number };
}): number {
  const behavioral = params.behavioral ?? 0;
  const w = params.weights ?? { semantic: 0.65, keyword: 0.25, behavioral: 0.1 };
  const score = w.semantic * params.semantic + w.keyword * params.keyword + w.behavioral * behavioral;
  return Math.min(1, Math.max(0, score));
}

