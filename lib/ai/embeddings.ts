import { pipeline } from '@xenova/transformers';

class EmbeddingService {
  private embedder: any = null;
  private initialized = false;

  async init() {
    if (this.initialized) return;
    console.log('Loading AI model...');
    this.embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    this.initialized = true;
    console.log('AI model ready!');
  }

  async generate(text: string): Promise<number[]> {
    await this.init();
    const result = await this.embedder(text, { pooling: 'mean', normalize: true });
    return Array.from(result.data);
  }
}

export const embeddings = new EmbeddingService();
