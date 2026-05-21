import type { JobRecommendation } from '@/lib/types/jobs';
import { MOCK_RECOMMENDATIONS } from '@/lib/mock/jobs';

export async function fetchJobRecommendations(): Promise<JobRecommendation[]> {
  try {
    const res = await fetch('/api/recommendations/jobs', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.recommendations ?? data;
    }
  } catch {
    /* fallback */
  }
  return MOCK_RECOMMENDATIONS;
}
