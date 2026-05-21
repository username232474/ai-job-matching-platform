export type JobType = 'full-time' | 'part-time' | 'contract' | 'remote';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';
export type SkillImportance = 'must-have' | 'nice-to-have';

export interface JobSkill {
  id: number;
  name: string;
  importance: SkillImportance;
}

export interface Job {
  id: number;
  title: string;
  description: string;
  companyName: string;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  jobType: JobType;
  experienceLevel: ExperienceLevel;
  isActive: boolean;
  applicationDeadline: string | null;
  skills: JobSkill[];
  matchScore?: number;
  createdAt?: string;
}

export interface JobFilters {
  search?: string;
  location?: string;
  jobType?: JobType | '';
  experienceLevel?: ExperienceLevel | '';
  salaryMin?: number;
  salaryMax?: number;
  remoteOnly?: boolean;
}

export interface SkillGapItem {
  skill: string;
  status: 'matched' | 'partial' | 'missing';
  importance?: SkillImportance;
}

export interface SkillGapReport {
  jobId: number;
  matchScore: number;
  matched: SkillGapItem[];
  partial: SkillGapItem[];
  missing: SkillGapItem[];
  estimatedWeeksToClose?: number;
}

export interface JobRecommendation {
  job: Job;
  matchScore: number;
  reason?: string;
}
