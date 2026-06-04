import type { Job, JobSkill } from '@shared/types/jobs';

export function mapJobRow(
  row: Record<string, unknown>,
  skills: JobSkill[] = []
): Job {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    companyName: String(
      row.company_name ?? row.companyName ?? row.employer_company ?? row.employer_name ?? 'Company'
    ),
    location: String(row.location ?? ''),
    salaryMin:
      row.salaryMin != null
        ? Number(row.salaryMin)
        : row.salary_min != null
          ? Number(row.salary_min)
          : null,
    salaryMax:
      row.salaryMax != null
        ? Number(row.salaryMax)
        : row.salary_max != null
          ? Number(row.salary_max)
          : null,
    jobType: (row.jobType ?? row.job_type ?? 'full-time') as Job['jobType'],
    experienceLevel: (row.experienceLevel ?? row.experience_level ?? 'mid') as Job['experienceLevel'],
    isActive: Boolean(row.isActive ?? row.is_active ?? true),
    applicationDeadline: row.applicationDeadline
      ? String(row.applicationDeadline)
      : row.application_deadline
        ? String(row.application_deadline)
        : null,
    skills,
    matchScore:
      row.matchScore != null
        ? Number(row.matchScore)
        : row.match_score != null
          ? Number(row.match_score)
          : undefined,
    createdAt: row.createdAt
      ? String(row.createdAt)
      : row.created_at
        ? String(row.created_at)
        : undefined,
    employerId: row.employerId
      ? String(row.employerId)
      : row.employer_id
        ? String(row.employer_id)
        : undefined,
  };
}
