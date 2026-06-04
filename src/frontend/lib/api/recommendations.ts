import type { JobRecommendation } from '@shared/types/jobs';

export async function fetchJobRecommendations(): Promise<JobRecommendation[]> {
  try {
    const res = await fetch('/api/recommendations/jobs', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.recommendations ?? data;
    }
  } catch {
    /* ignore */
  }
  return [];
}
