/**
 * Unit Tests: Embedding generation
 * Task 21.3 — Requirements: 21.2
 */

import { describe, it, expect } from 'vitest';
import {
  generateEmbedding,
  embeddingToJson,
  embeddingFromJson,
} from '@backend/lib/matching/embeddings';

const DIM = 384;

describe('generateEmbedding', () => {
  it('returns a 384-dimensional vector', async () => {
    const vec = await generateEmbedding('Software engineer with React skills');
    expect(vec).toHaveLength(DIM);
  });

  it('returns a zero vector for empty text', async () => {
    const vec = await generateEmbedding('');
    expect(vec).toHaveLength(DIM);
    expect(vec.every((v) => v === 0)).toBe(true);
  });

  it('returns a zero vector for whitespace-only text', async () => {
    const vec = await generateEmbedding('   ');
    expect(vec).toHaveLength(DIM);
    expect(vec.every((v) => v === 0)).toBe(true);
  });

  it('produces a unit-normalised vector (L2 norm ≈ 1)', async () => {
    const vec = await generateEmbedding('Python developer with Django experience');
    const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
    expect(norm).toBeGreaterThan(0);
    expect(norm).toBeCloseTo(1, 5);
  });

  it('returns different vectors for semantically different texts', async () => {
    const v1 = await generateEmbedding('frontend react developer');
    const v2 = await generateEmbedding('database administrator postgresql');
    // Vectors should not be identical
    expect(v1).not.toEqual(v2);
  });

  it('is deterministic — same input produces same output', async () => {
    const text = 'TypeScript Node.js backend engineer';
    const v1 = await generateEmbedding(text);
    const v2 = await generateEmbedding(text);
    expect(v1).toEqual(v2);
  });

  it('handles long text without throwing', async () => {
    const longText = 'skill '.repeat(2000);
    await expect(generateEmbedding(longText)).resolves.toHaveLength(DIM);
  });
});

describe('embeddingToJson / embeddingFromJson', () => {
  it('round-trips a vector correctly', async () => {
    const vec = await generateEmbedding('full-stack developer');
    const json = embeddingToJson(vec);
    const parsed = embeddingFromJson(json);
    expect(parsed).not.toBeNull();
    expect(parsed).toHaveLength(DIM);
    // Each value should be equal (float precision)
    parsed!.forEach((v, i) => expect(v).toBeCloseTo(vec[i], 10));
  });

  it('embeddingFromJson returns null for null input', () => {
    expect(embeddingFromJson(null)).toBeNull();
  });

  it('embeddingFromJson returns null for undefined input', () => {
    expect(embeddingFromJson(undefined)).toBeNull();
  });

  it('embeddingFromJson returns null for invalid JSON', () => {
    expect(embeddingFromJson('not-json')).toBeNull();
  });

  it('embeddingFromJson returns null for non-array JSON', () => {
    expect(embeddingFromJson('{"key":"value"}')).toBeNull();
  });
});
