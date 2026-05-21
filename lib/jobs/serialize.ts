import type { Job, JobSkill } from '@/lib/types/jobs';

export function mapJobRow(
  row: Record<string, unknown>,
  skills: JobSkill[] = []
): Job {
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    companyName: String(row.company_name ?? row.employer_name ?? 'Company'),
    location: String(row.location ?? ''),
    salaryMin: row.salary_min != null ? Number(row.salary_min) : null,
    salaryMax: row.salary_max != null ? Number(row.salary_max) : null,
    jobType: (row.job_type as Job['jobType']) || 'full-time',
    experienceLevel: (row.experience_level as Job['experienceLevel']) || 'mid',
    isActive: Boolean(row.is_active ?? true),
    applicationDeadline: row.application_deadline
      ? String(row.application_deadline)
      : null,
    skills,
    matchScore: row.match_score != null ? Number(row.match_score) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}
