import type { Job, JobFilters } from '@/lib/types/jobs';
import { filterMockJobs, getMockJob, MOCK_JOBS } from '@/lib/mock/jobs';

function buildQuery(filters: JobFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.location) params.set('location', filters.location);
  if (filters.jobType) params.set('jobType', filters.jobType);
  if (filters.experienceLevel) params.set('experienceLevel', filters.experienceLevel);
  if (filters.salaryMin) params.set('salaryMin', String(filters.salaryMin));
  if (filters.salaryMax) params.set('salaryMax', String(filters.salaryMax));
  if (filters.remoteOnly) params.set('remoteOnly', 'true');
  const q = params.toString();
  return q ? `?${q}` : '';
}

export async function fetchJobs(filters: JobFilters = {}): Promise<Job[]> {
  try {
    const res = await fetch(`/api/jobs${buildQuery(filters)}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.jobs ?? data;
    }
  } catch {
    /* Abebech API not ready — use mock */
  }
  return filterMockJobs(filters as Record<string, string | number | boolean | undefined>);
}

export async function fetchJobById(id: number): Promise<Job | null> {
  try {
    const res = await fetch(`/api/jobs/${id}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.job ?? data;
    }
  } catch {
    /* fallback */
  }
  return getMockJob(id) ?? null;
}

export async function fetchJobsOrEmpty(filters: JobFilters = {}): Promise<Job[]> {
  const jobs = await fetchJobs(filters);
  return jobs.length > 0 ? jobs : MOCK_JOBS;
}
