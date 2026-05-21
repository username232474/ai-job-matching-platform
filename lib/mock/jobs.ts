import type { Job, JobRecommendation, SkillGapReport } from '@/lib/types/jobs';

export const MOCK_JOBS: Job[] = [
  {
    id: 'job_mock_1',
    title: 'Frontend Developer',
    description:
      'Build responsive web applications with React and TypeScript. Collaborate with design and backend teams.',
    companyName: 'TechFlow Ethiopia',
    location: 'Addis Ababa',
    salaryMin: 25000,
    salaryMax: 45000,
    jobType: 'full-time',
    experienceLevel: 'mid',
    isActive: true,
    applicationDeadline: '2026-08-01',
    skills: [
      { id: 's1', name: 'React', importance: 'must-have' },
      { id: 's2', name: 'TypeScript', importance: 'must-have' },
      { id: 's3', name: 'CSS', importance: 'nice-to-have' },
    ],
    matchScore: 82,
  },
  {
    id: 'job_mock_2',
    title: 'Full Stack Engineer',
    description:
      'Work on Next.js APIs, PostgreSQL, and AI-powered matching features for a job platform.',
    companyName: 'MatchAI Labs',
    location: 'Remote',
    salaryMin: 35000,
    salaryMax: 60000,
    jobType: 'remote',
    experienceLevel: 'senior',
    isActive: true,
    applicationDeadline: '2026-09-15',
    skills: [
      { id: 's4', name: 'Next.js', importance: 'must-have' },
      { id: 's5', name: 'PostgreSQL', importance: 'must-have' },
      { id: 's6', name: 'Node.js', importance: 'must-have' },
    ],
    matchScore: 74,
  },
  {
    id: 'job_mock_3',
    title: 'Junior UI Developer',
    description:
      'Assist in building Material UI dashboards and data visualizations for HR tech products.',
    companyName: 'HireSmart',
    location: 'Addis Ababa',
    salaryMin: 15000,
    salaryMax: 28000,
    jobType: 'full-time',
    experienceLevel: 'entry',
    isActive: true,
    applicationDeadline: null,
    skills: [
      { id: 's7', name: 'JavaScript', importance: 'must-have' },
      { id: 's8', name: 'Material UI', importance: 'nice-to-have' },
    ],
    matchScore: 91,
  },
  {
    id: 'job_mock_4',
    title: 'Backend JavaScript Engineer',
    description:
      'Design REST APIs, integrate vector search, and optimize database queries for semantic job matching.',
    companyName: 'CloudNine',
    location: 'Hawassa',
    salaryMin: 30000,
    salaryMax: 50000,
    jobType: 'contract',
    experienceLevel: 'mid',
    isActive: true,
    applicationDeadline: '2026-07-20',
    skills: [
      { id: 's9', name: 'Node.js', importance: 'must-have' },
      { id: 's10', name: 'Drizzle ORM', importance: 'nice-to-have' },
      { id: 's11', name: 'pgvector', importance: 'nice-to-have' },
    ],
    matchScore: 68,
  },
];

export const MOCK_RECOMMENDATIONS: JobRecommendation[] = MOCK_JOBS.slice(0, 3).map(
  (job, i) => ({
    job,
    matchScore: job.matchScore ?? 80 - i * 4,
    reason: i === 0 ? 'Strong skill overlap' : i === 1 ? 'Trending in your field' : 'Similar to jobs you viewed',
  })
);

export function getMockJob(id: string): Job | undefined {
  return MOCK_JOBS.find((j) => j.id === id);
}

export function getMockSkillGap(jobId: string): SkillGapReport {
  const job = getMockJob(jobId) ?? MOCK_JOBS[0];
  return {
    jobId,
    matchScore: job.matchScore ?? 75,
    matched: [
      { skill: 'React', status: 'matched', importance: 'must-have' },
      { skill: 'TypeScript', status: 'matched', importance: 'must-have' },
    ],
    partial: [{ skill: 'Next.js', status: 'partial', importance: 'must-have' }],
    missing: [
      { skill: 'GraphQL', status: 'missing', importance: 'nice-to-have' },
      { skill: 'AWS', status: 'missing', importance: 'nice-to-have' },
    ],
    estimatedWeeksToClose: 6,
  };
}

export function filterMockJobs(filters: Record<string, string | number | boolean | undefined>): Job[] {
  let list = [...MOCK_JOBS];
  const search = String(filters.search ?? '').toLowerCase();
  const location = String(filters.location ?? '').toLowerCase();
  const jobType = filters.jobType as string;
  const experienceLevel = filters.experienceLevel as string;

  if (search) {
    list = list.filter(
      (j) =>
        j.title.toLowerCase().includes(search) ||
        j.companyName.toLowerCase().includes(search) ||
        j.skills.some((s) => s.name.toLowerCase().includes(search))
    );
  }
  if (location) {
    list = list.filter((j) => j.location.toLowerCase().includes(location));
  }
  if (jobType) {
    list = list.filter((j) => j.jobType === jobType);
  }
  if (experienceLevel) {
    list = list.filter((j) => j.experienceLevel === experienceLevel);
  }
  if (filters.remoteOnly) {
    list = list.filter((j) => j.jobType === 'remote' || j.location.toLowerCase() === 'remote');
  }
  const salaryMin = Number(filters.salaryMin);
  if (salaryMin > 0) {
    list = list.filter((j) => (j.salaryMax ?? 0) >= salaryMin);
  }
  return list;
}
