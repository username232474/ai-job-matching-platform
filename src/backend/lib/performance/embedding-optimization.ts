import { pipeline } from '@xenova/transformers';

export class EmbeddingOptimizer {
  private model: any = null;
  private modelLoaded: boolean = false;

  /**
   * Load embedding model with caching
   */
  async loadModel() {
    if (this.modelLoaded) return this.model;

    try {
      this.model = await pipeline(
        'feature-extraction',
        'Xenova/all-MiniLM-L6-v2',
        {
          quantized: true, // Use quantized model for faster inference
          progress_callback: (progress: any) => {
            if (progress.status === 'progress') {
              console.log(`Model loading: ${progress.progress}%`);
            }
          },
        }
      );
      this.modelLoaded = true;
      console.log('Embedding model loaded successfully');
      return this.model;
    } catch (error) {
      console.error('Error loading embedding model:', error);
      throw error;
    }
  }

  /**
   * Generate embedding for single text
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const model = await this.loadModel();
    
    const output = await model(text, {
      pooling: 'mean',
      normalize: true,
    });

    return Array.from(output.data);
  }

  /**
   * Batch generate embeddings for multiple texts
   */
  async generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
    const model = await this.loadModel();
    const batchSize = 32;
    const embeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchEmbeddings = await Promise.all(
        batch.map(text => this.generateEmbedding(text))
      );
      embeddings.push(...batchEmbeddings);
      
      console.log(`Processed ${Math.min(i + batchSize, texts.length)}/${texts.length} embeddings`);
    }

    return embeddings;
  }

  /**
   * Generate embedding with caching
   */
  async generateCachedEmbedding(text: string, cache: Map<string, number[]>): Promise<number[]> {
    const cacheKey = text.toLowerCase().trim();
    
    if (cache.has(cacheKey)) {
      console.log('Cache hit for embedding');
      return cache.get(cacheKey)!;
    }

    const embedding = await this.generateEmbedding(text);
    cache.set(cacheKey, embedding);
    
    return embedding;
  }

  /**
   * Precompute embeddings for frequently searched terms
   */
  async precomputeEmbeddings(terms: string[]): Promise<Map<string, number[]>> {
    const cache = new Map<string, number[]>();
    
    console.log(`Precomputing embeddings for ${terms.length} terms`);
    const embeddings = await this.generateBatchEmbeddings(terms);
    
    terms.forEach((term, index) => {
      cache.set(term.toLowerCase().trim(), embeddings[index]);
    });

    console.log('Precomputed embeddings cached');
    return cache;
  }

  /**
   * Optimize text before embedding generation
   */
  optimizeText(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\w\s]/g, '') // Remove special characters
      .substring(0, 512); // Limit to 512 characters
  }

  /**
   * Calculate cosine similarity between two embeddings
   */
  static cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Embeddings must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Find most similar embeddings
   */
  static findMostSimilar(
    queryEmbedding: number[],
    embeddings: number[][],
    topK: number = 10
  ): Array<{ index: number; similarity: number }> {
    const similarities = embeddings.map((embedding, index) => ({
      index,
      similarity: this.cosineSimilarity(queryEmbedding, embedding),
    }));

    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  /**
   * Unload model to free memory
   */
  unloadModel() {
    if (this.model) {
      this.model = null;
      this.modelLoaded = false;
      console.log('Embedding model unloaded');
    }
  }
}

export const embeddingOptimizer = new EmbeddingOptimizer();
