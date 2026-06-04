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

  async generateBatch(texts: string[]): Promise<number[][]> {
    await this.init();
    const results = await Promise.all(
      texts.map(text => this.embedder(text, { pooling: 'mean', normalize: true }))
    );
    return results.map(result => Array.from(result.data));
  }

  async generateProfileEmbedding(profile: {
    bio?: string;
    skills: string[];
    experience: string[];
    education: string;
  }): Promise<number[]> {
    const text = [
      profile.bio || '',
      ...profile.skills,
      ...profile.experience,
      profile.education
    ].join(' ');
    return this.generate(text);
  }

  async generateJobEmbedding(job: {
    title: string;
    description: string;
    requirements?: string;
    responsibilities?: string;
    skills: string[];
  }): Promise<number[]> {
    const text = [
      job.title,
      job.description,
      job.requirements || '',
      job.responsibilities || '',
      ...job.skills
    ].join(' ');
    return this.generate(text);
  }

  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same length');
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
}

export const embeddings = new EmbeddingService();
