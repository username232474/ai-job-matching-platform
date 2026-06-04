/** 384-dimension vectors — Transformers.js when enabled, else deterministic fallback */

const DIM = 384;

function simpleEmbedding(text: string): number[] {
  const vec = new Array(DIM).fill(0);
  const tokens = text.toLowerCase().split(/\W+/).filter(Boolean);
  for (const token of tokens) {
    let h = 0;
    for (let i = 0; i < token.length; i++) {
      h = (h << 5) - h + token.charCodeAt(i);
      h |= 0;
    }
    const idx = Math.abs(h) % DIM;
    vec[idx] += 1;
    vec[(idx + 7) % DIM] += 0.5;
  }
  let norm = 0;
  for (let i = 0; i < DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  return vec.map((v) => v / norm);
}

async function transformersEmbedding(text: string): Promise<number[]> {
  const { pipeline } = await import('@xenova/transformers');
  type FeaturePipeline = Awaited<ReturnType<typeof pipeline<'feature-extraction'>>>;
  // Use multilingual model when USE_MULTILINGUAL=true — supports Amharic, Afaan Oromo,
  // Tigrinya, Arabic, English, and 50+ other languages via paraphrase-multilingual-MiniLM-L12-v2
  const model =
    process.env.USE_MULTILINGUAL === 'true'
      ? 'Xenova/paraphrase-multilingual-MiniLM-L12-v2'
      : 'Xenova/all-MiniLM-L6-v2';
  const ext = (await pipeline('feature-extraction', model, {
    quantized: true,
  })) as FeaturePipeline;
  const output = await ext(text.trim().slice(0, 8000), { pooling: 'mean', normalize: true });
  return Array.from(output.data as Float32Array | number[]);
}

/** Generate embedding — set USE_TRANSFORMERS=true to use MiniLM on supported hosts */
export async function generateEmbedding(text: string): Promise<number[]> {
  const clean = text.trim().slice(0, 8000);
  if (!clean) return new Array(DIM).fill(0);

  if (process.env.USE_TRANSFORMERS === 'true') {
    try {
      return await transformersEmbedding(clean);
    } catch (err) {
      console.warn('Transformers.js unavailable, using simple embeddings:', err);
    }
  }
  return simpleEmbedding(clean);
}

export function embeddingToJson(vector: number[]): string {
  return JSON.stringify(vector);
}

export function embeddingFromJson(stored: string | null | undefined): number[] | null {
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as number[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
