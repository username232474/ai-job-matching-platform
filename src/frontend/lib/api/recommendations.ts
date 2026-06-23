import type { JobRecommendation } from '@shared/types/jobs';

export type JobRecommendationsResult = {
  recommendations: JobRecommendation[];
  error?: string;
};

export async function fetchJobRecommendations(): Promise<JobRecommendationsResult> {
  try {
    const res = await fetch('/api/recommendations/jobs', { credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      return { recommendations: data.recommendations ?? data ?? [] };
    }
    if (res.status === 401 || res.status === 403) {
      return { recommendations: [], error: 'Please log in as a job seeker to see recommendations.' };
    }
    return {
      recommendations: [],
      error: data.error ?? 'Could not load job recommendations. Check your connection and try again.',
    };
  } catch {
    return {
      recommendations: [],
      error: 'Network error — could not reach the server. Check internet and database connection.',
    };
  }
}
