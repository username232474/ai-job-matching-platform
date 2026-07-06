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
      row['companyName'] ?? row.companyName ?? row.employer_company ?? row.employer_name ?? 'Company'
    ),
    location: String(row.location ?? ''),
    salaryMin:
      row.salaryMin != null
        ? Number(row.salaryMin)
        : row['salaryMin'] != null
          ? Number(row['salaryMin'])
          : null,
    salaryMax:
      row.salaryMax != null
        ? Number(row.salaryMax)
        : row['salaryMax'] != null
          ? Number(row['salaryMax'])
          : null,
    jobType: (row.jobType ?? row['jobType'] ?? 'full-time') as Job['jobType'],
    experienceLevel: (row.experienceLevel ?? row['experienceLevel'] ?? 'mid') as Job['experienceLevel'],
    isActive: Boolean(row.isActive ?? row['isActive'] ?? true),
    applicationDeadline: row.applicationDeadline
      ? String(row.applicationDeadline)
      : row['applicationDeadline']
        ? String(row['applicationDeadline'])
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
      : row['createdAt']
        ? String(row['createdAt'])
        : undefined,
    employerId: row.employerId
      ? String(row.employerId)
      : row['employerId']
        ? String(row['employerId'])
        : undefined,
  };
}
