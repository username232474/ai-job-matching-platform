/**
 * Unified embedding service — delegates to matching/embeddings.ts
 * so search, recommendations, and workers share one implementation.
 */
import {
  generateEmbedding,
  embeddingToJson,
  embeddingFromJson,
} from '@backend/lib/matching/embeddings';
import { cosineSimilarity } from '@backend/lib/matching/similarity';

class EmbeddingService {
  async generate(text: string): Promise<number[]> {
    return generateEmbedding(text);
  }

  async generateBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => generateEmbedding(text)));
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
      profile.education,
    ].join(' ');
    return generateEmbedding(text);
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
      ...job.skills,
    ].join(' ');
    return generateEmbedding(text);
  }

  cosineSimilarity(a: number[], b: number[]): number {
    return cosineSimilarity(a, b);
  }
}

export const embeddings = new EmbeddingService();
export { generateEmbedding, embeddingToJson, embeddingFromJson };
