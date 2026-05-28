import type {
  Application,
  ApplicationStatus,
  ApplicationWithJob,
  ApplicantView,
} from '@/lib/types/jobs';

export interface SeekerApplicationsDashboard {
  applications: ApplicationWithJob[];
  stats: {
    total: number;
    pending: number;
    shortlisted: number;
    rejected: number;
  };
  recent: ApplicationWithJob[];
}

async function parseError(res: Response): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return (data as { error?: string }).error || 'Request failed';
}

export async function checkIfApplied(
  jobId: string
): Promise<{ applied: boolean; applicationId: string | null }> {
  const res = await fetch(`/api/applications?jobId=${jobId}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchApplications(): Promise<ApplicationWithJob[]> {
  const res = await fetch('/api/applications', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.applications ?? [];
}

/** Seeker dashboard — GET /api/applications/my */
export async function fetchMyApplications(): Promise<SeekerApplicationsDashboard> {
  const res = await fetch('/api/applications/my', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchApplication(id: string): Promise<Application> {
  const res = await fetch(`/api/applications/${id}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.application;
}

export async function submitApplication(
  jobId: string,
  coverLetter?: string
): Promise<Application> {
  const res = await fetch('/api/applications', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId, coverLetter }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.application;
}

export async function withdrawApplication(applicationId: string): Promise<void> {
  const res = await fetch(`/api/applications/${applicationId}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function fetchJobApplicants(
  jobId: string
): Promise<{ applicants: ApplicantView[]; total: number; jobTitle?: string }> {
  const res = await fetch(`/api/applications/job/${jobId}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<Application> {
  const res = await fetch(`/api/applications/${applicationId}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return data.application;
}
