import type { Application, ApplicationStatus, ApplicationWithJob, ApplicantView, Job } from '@shared/types/jobs';
import { mapJobRow } from '@backend/lib/jobs/serialize';

export function mapApplicationRow(row: Record<string, unknown>): Application {
  return {
    id: String(row.id),
    jobId: String(row.jobId ?? row.job_id),
    seekerId: String(row.jobSeekerId ?? row.seeker_id ?? row.seekerId),
    status: String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.matchScore != null ? Number(row.matchScore) : row.match_score != null ? Number(row.match_score) : null,
    coverLetter: row.coverLetter ? String(row.coverLetter) : row.cover_letter ? String(row.cover_letter) : null,
    appliedAt: String(row.appliedAt ?? row.applied_at),
    updatedAt: String(row.updatedAt ?? row.updated_at),
  };
}

export function mapApplicationWithJob(row: Record<string, unknown>): ApplicationWithJob {
  const app = mapApplicationRow(row);
  const job = mapJobRow({
    id: row.jobId ?? row.job_id,
    title: row.jobTitle ?? row.title,
    company_name: row.companyName ?? row.company_name,
    location: row.location,
    jobType: row.jobType ?? row.job_type,
    experienceLevel: row.experienceLevel ?? row.experience_level,
    salaryMin: row.salaryMin ?? row.salary_min,
    salaryMax: row.salaryMax ?? row.salary_max,
    isActive: row.isActive ?? row.is_active ?? true,
    applicationDeadline: row.applicationDeadline ?? row.application_deadline,
    createdAt: row.jobCreatedAt ?? row.createdAt,
  });
  return { ...app, job };
}

export function mapApplicantView(row: Record<string, unknown>): ApplicantView {
  return {
    applicationId: String(row.applicationId ?? row.id),
    seekerId: String(row.seekerId ?? row.jobSeekerId ?? row.seeker_id),
    seekerName: String(row.seekerName ?? row.candidateName ?? ''),
    seekerEmail: String(row.seekerEmail ?? row.candidateEmail ?? ''),
    status: String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.matchScore != null ? Number(row.matchScore) : row.match_score != null ? Number(row.match_score) : null,
    coverLetter: row.coverLetter ? String(row.coverLetter) : row.cover_letter ? String(row.cover_letter) : null,
    appliedAt: String(row.appliedAt ?? row.applied_at),
  };
}
