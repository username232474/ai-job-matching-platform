/**
 * SHARED — Career roadmap data and logic.
 * No DB or React imports allowed here.
 */

export interface CareerStep {
  title: string;
  yearsRequired: number;
  skills: string[];
  salaryRange: { min: number; max: number };
}

export const careerRoadmaps: Record<string, CareerStep[]> = {
  'Software Development': [
    {
      title: 'Junior Developer',
      yearsRequired: 0,
      skills: ['Programming Basics', 'Version Control'],
      salaryRange: { min: 40000, max: 60000 },
    },
    {
      title: 'Mid-Level Developer',
      yearsRequired: 2,
      skills: ['System Design', 'Testing'],
      salaryRange: { min: 70000, max: 90000 },
    },
    {
      title: 'Senior Developer',
      yearsRequired: 5,
      skills: ['Architecture', 'Mentoring'],
      salaryRange: { min: 100000, max: 130000 },
    },
    {
      title: 'Lead/Architect',
      yearsRequired: 8,
      skills: ['Technical Leadership', 'Strategic Planning'],
      salaryRange: { min: 140000, max: 180000 },
    },
  ],
  'Data Science': [
    {
      title: 'Junior Data Analyst',
      yearsRequired: 0,
      skills: ['SQL', 'Statistics'],
      salaryRange: { min: 50000, max: 70000 },
    },
    {
      title: 'Data Scientist',
      yearsRequired: 3,
      skills: ['Machine Learning', 'Python'],
      salaryRange: { min: 90000, max: 120000 },
    },
    {
      title: 'Senior Data Scientist',
      yearsRequired: 6,
      skills: ['Deep Learning', 'Big Data'],
      salaryRange: { min: 130000, max: 160000 },
    },
    {
      title: 'Lead Data Scientist',
      yearsRequired: 9,
      skills: ['Research', 'Team Leadership'],
      salaryRange: { min: 170000, max: 220000 },
    },
  ],
};

export function generateCareerRoadmap(
  category: string,
  currentYears: number
): (CareerStep & { isCurrent: boolean; isCompleted: boolean })[] {
  const roadmap = careerRoadmaps[category] ?? careerRoadmaps['Software Development'];
  return roadmap.map((step, i) => ({
    ...step,
    isCurrent:
      currentYears >= step.yearsRequired &&
      currentYears < (roadmap[i + 1]?.yearsRequired ?? 100),
    isCompleted: currentYears >= (roadmap[i + 1]?.yearsRequired ?? 100),
  }));
}
