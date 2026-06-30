import type { Application, ApplicationStatus, ApplicationWithJob, ApplicantView } from '@shared/types/jobs';
import { mapJobRow } from '@backend/lib/jobs/serialize';

export function mapApplicationRow(row: Record<string, unknown>): Application {
  return {
    id: String(row.id),
    jobId:    String(row.job_id    ?? row.jobId),
    seekerId: String(row.seeker_id ?? row.jobSeekerId ?? row.seekerId),
    status:   String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.match_score != null
      ? Number(row.match_score)
      : row.matchScore != null ? Number(row.matchScore) : null,
    coverLetter: row.cover_letter
      ? String(row.cover_letter)
      : row.coverLetter ? String(row.coverLetter) : null,
    appliedAt: String(row.applied_at ?? row.appliedAt),
    updatedAt: String(row.updated_at ?? row.updatedAt),
  };
}

export function mapApplicationWithJob(row: Record<string, unknown>): ApplicationWithJob {
  const app = mapApplicationRow(row);
  const job = mapJobRow({
    id:                 row.job_id      ?? row.jobId,
    title:              row.title,
    company_name:       row.company_name ?? row.companyName,
    location:           row.location,
    job_type:           row.job_type    ?? row.jobType,
    experience_level:   row.experience_level ?? row.experienceLevel,
    salary_min:         row.salary_min  ?? row.salaryMin,
    salary_max:         row.salary_max  ?? row.salaryMax,
    is_active:          row.is_active   ?? row.isActive ?? true,
    application_deadline: row.application_deadline ?? row.applicationDeadline,
    created_at:         row.job_created_at ?? row.jobCreatedAt ?? row.createdAt,
  });
  return { ...app, job };
}

export function mapApplicantView(row: Record<string, unknown>): ApplicantView {
  return {
    applicationId: String(row.id ?? row.applicationId),
    seekerId: String(row.seeker_id ?? row.seekerId ?? row.jobSeekerId),
    seekerName:  String(row.candidate_name ?? row.seekerName  ?? row.candidateName  ?? ''),
    seekerEmail: String(row.candidate_email ?? row.seekerEmail ?? row.candidateEmail ?? ''),
    status:    String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.match_score != null
      ? Number(row.match_score)
      : row.matchScore != null ? Number(row.matchScore) : null,
    coverLetter: row.cover_letter
      ? String(row.cover_letter)
      : row.coverLetter ? String(row.coverLetter) : null,
    appliedAt: String(row.applied_at ?? row.appliedAt),
  };
}
