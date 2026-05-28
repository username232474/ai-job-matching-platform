import type { Job, JobFilters } from '@/lib/types/jobs';
import type { SkillInput, JobFormValues } from '@/components/jobs/JobForm';

function buildQuery(filters: JobFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.location) params.set('location', filters.location);
  if (filters.jobType) params.set('jobType', filters.jobType);
  if (filters.experienceLevel) params.set('experienceLevel', filters.experienceLevel);
  if (filters.salaryMin) params.set('salaryMin', String(filters.salaryMin));
  if (filters.salaryMax) params.set('salaryMax', String(filters.salaryMax));
  if (filters.remoteOnly) params.set('remoteOnly', 'true');
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize));
  const q = params.toString();
  return q ? `?${q}` : '';
}

async function parseError(res: Response): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return (data as { error?: string }).error || 'Request failed';
}

export async function fetchJobs(filters: JobFilters = {}): Promise<Job[]> {
  try {
    const res = await fetch(`/api/jobs${buildQuery(filters)}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      const jobs = data.jobs ?? data;
      if (Array.isArray(jobs)) return jobs;
    }
  } catch {
    /* ignore */
  }
  return [];
}

export async function fetchJobById(id: string): Promise<Job | null> {
  try {
    const res = await fetch(`/api/jobs/${id}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.job ?? data;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function jobToFormValues(job: Job): JobFormValues {
  return {
    title: job.title,
    companyName: job.companyName,
    description: job.description,
    location: job.location,
    salaryMin: job.salaryMin != null ? String(job.salaryMin) : '',
    salaryMax: job.salaryMax != null ? String(job.salaryMax) : '',
    jobType: job.jobType,
    experienceLevel: job.experienceLevel,
    applicationDeadline: job.applicationDeadline
      ? job.applicationDeadline.slice(0, 10)
      : '',
  };
}

export function jobSkillsToInput(job: Job): SkillInput[] {
  if (job.skills.length === 0) return [{ name: '', importance: 'must-have' }];
  return job.skills.map((s) => ({
    name: s.name,
    importance: s.importance,
  }));
}

export async function createJob(
  values: JobFormValues,
  skills: SkillInput[]
): Promise<Job> {
  const res = await fetch('/api/jobs', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...values,
      salaryMin: values.salaryMin ? Number(values.salaryMin) : null,
      salaryMax: values.salaryMax ? Number(values.salaryMax) : null,
      applicationDeadline: values.applicationDeadline || null,
      skills,
    }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.job;
}

export async function updateJob(
  jobId: string,
  values: JobFormValues,
  skills: SkillInput[]
): Promise<Job> {
  const res = await fetch(`/api/jobs/${jobId}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...values,
      salaryMin: values.salaryMin ? Number(values.salaryMin) : null,
      salaryMax: values.salaryMax ? Number(values.salaryMax) : null,
      applicationDeadline: values.applicationDeadline || null,
      skills,
    }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.job;
}

export async function deleteJob(jobId: string): Promise<void> {
  const res = await fetch(`/api/jobs/${jobId}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function setJobActive(jobId: string, isActive: boolean): Promise<Job> {
  const res = await fetch(`/api/jobs/${jobId}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.job;
}

export interface EmployerJobSummary {
  jobId: string;
  title: string;
  companyName: string;
  isActive: boolean;
  applicantCount: number;
  newCount: number;
  pendingCount: number;
  createdAt: string;
}

export interface EmployerJobsDashboard {
  jobs: EmployerJobSummary[];
  stats: {
    activeJobs: number;
    totalJobs: number;
    totalApplicants: number;
    pendingReview: number;
  };
}

export async function fetchMyJobs(): Promise<EmployerJobsDashboard> {
  const res = await fetch('/api/jobs/my', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}
