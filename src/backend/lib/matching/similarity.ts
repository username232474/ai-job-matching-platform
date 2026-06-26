export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Map cosine similarity (0–1) to a human-readable match percentage (0–100).
 *
 * Raw cosine similarity from sentence embeddings (MiniLM / hash fallback) sits in
 * a narrow band: even strong matches rarely exceed 0.5, and unrelated text can
 * still score 0.1–0.2 due to shared vocabulary.  Mapping raw similarity × 100
 * makes every match look like 2–40%, regardless of actual fit.
 *
 * Calibration:
 *   sim ≤ 0.10  → 0%      (no match)
 *   sim = 0.30  → ~36%    (weak)
 *   sim = 0.45  → ~64%    (moderate)
 *   sim ≥ 0.65  → 100%    (excellent)
 *
 * Formula: clamp((sim - 0.10) / 0.55, 0, 1) × 100
 */
export function toMatchScore(similarity: number): number {
  const MIN_SIM = 0.10;
  const RANGE   = 0.55;
  const calibrated = Math.min(1, Math.max(0, (similarity - MIN_SIM) / RANGE));
  return Math.round(calibrated * 100);
}

/**
 * Convert a raw skill-overlap ratio (0–1) to a match percentage.
 * Skill overlap is already on a meaningful 0–1 scale, so we just
 * scale it directly — no cosine calibration needed.
 *   0 matched  → 0%
 *   half matched → 50%
 *   all matched → 100%
 */
export function skillOverlapToScore(ratio: number): number {
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100);
}
