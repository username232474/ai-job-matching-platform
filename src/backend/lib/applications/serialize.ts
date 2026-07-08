import type { Application, ApplicationStatus, ApplicationWithJob, ApplicantView } from '@shared/types/jobs';
import { mapJobRow } from '@backend/lib/jobs/serialize';

export function mapApplicationRow(row: Record<string, unknown>): Application {
  return {
    id: String(row.id),
    jobId: String(row['jobId'] ?? row.jobId),
    seekerId: String(row['jobSeekerId'] ?? row.jobSeekerId ?? row.seekerId),
    status: String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.match_score != null
      ? Number(row.match_score)
      : row.matchScore != null ? Number(row.matchScore) : null,
    coverLetter: row['coverLetter']
      ? String(row['coverLetter'])
      : row.coverLetter ? String(row.coverLetter) : null,
    appliedAt: String(row['appliedAt'] ?? row.appliedAt),
    updatedAt: String(row['updatedAt'] ?? row.updatedAt),
  };
}

export function mapApplicationWithJob(row: Record<string, unknown>): ApplicationWithJob {
  const app = mapApplicationRow(row);
  const job = mapJobRow({
    id:                  row['jobId']               ?? row.jobId,
    title:               row.title,
    companyName:         row['companyName']          ?? row.companyName,
    location:            row.location,
    jobType:             row['jobType']              ?? row.jobType,
    experienceLevel:     row['experienceLevel']      ?? row.experienceLevel,
    salaryMin:           row['salaryMin']            ?? row.salaryMin,
    salaryMax:           row['salaryMax']            ?? row.salaryMax,
    isActive:            row['isActive']             ?? row.isActive ?? true,
    applicationDeadline: row['applicationDeadline']  ?? row.applicationDeadline,
    createdAt:           row.job_created_at          ?? row.jobCreatedAt ?? row.createdAt,
  });
  return { ...app, job };
}

export function mapApplicantView(row: Record<string, unknown>): ApplicantView {
  return {
    applicationId: String(row.id ?? row.applicationId ?? row.application_id),
    seekerId: String(row['jobSeekerId'] ?? row.seekerId ?? row.seeker_id ?? row.jobSeekerId),
    seekerName:  String(row.seeker_name  ?? row.seekerName  ?? row.candidate_name  ?? ''),
    seekerEmail: String(row.seeker_email ?? row.seekerEmail ?? row.candidate_email ?? ''),
    status: String(row.status ?? 'applied') as ApplicationStatus,
    matchScore: row.match_score != null
      ? Number(row.match_score)
      : row.matchScore != null ? Number(row.matchScore) : null,
    coverLetter: row['coverLetter']
      ? String(row['coverLetter'])
      : row.cover_letter ? String(row.cover_letter) : null,
    appliedAt: String(row['appliedAt'] ?? row.appliedAt ?? row.applied_at),
  };
}
