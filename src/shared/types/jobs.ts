/**
 * SHARED TYPES — used by both frontend and backend.
 * Do NOT import any frontend (React/MUI) or backend (DB/Node) code here.
 */

export type JobType = 'full-time' | 'part-time' | 'contract' | 'remote';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';
export type SkillImportance = 'must-have' | 'nice-to-have';

export interface JobSkill {
  id: string;
  name: string;
  importance: SkillImportance;
}

export interface Job {
  id: string;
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
  employerId?: string;
}

export interface JobFilters {
  search?: string;
  location?: string;
  jobType?: JobType | '';
  experienceLevel?: ExperienceLevel | '';
  salaryMin?: number;
  salaryMax?: number;
  remoteOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface SkillGapItem {
  skill: string;
  status: 'matched' | 'partial' | 'missing';
  importance?: SkillImportance;
}

export interface SkillGapReport {
  jobId: string;
  matchScore: number;
  matched: SkillGapItem[];
  partial: SkillGapItem[];
  missing: SkillGapItem[];
  estimatedWeeksToClose?: number;
}

export interface RecommendationExplanation {
  primaryReason: string;
  matchingSkills: string[];
  missingSkills: string[];
  confidence: 'high' | 'medium' | 'low';
}

export interface JobRecommendation {
  job: Job;
  matchScore: number;
  reason?: string;
  explanation?: RecommendationExplanation;
}

export type ApplicationStatus =
  | 'applied'
  | 'reviewed'
  | 'shortlisted'
  | 'rejected'
  | 'hired';

export interface Application {
  id: string;
  jobId: string;
  seekerId: string;
  status: ApplicationStatus;
  matchScore: number | null;
  coverLetter: string | null;
  appliedAt: string;
  updatedAt: string;
}

export interface ApplicationWithJob extends Application {
  job: Job;
}

export interface ApplicantView {
  applicationId: string;
  seekerId: string;
  seekerName: string;
  seekerEmail: string;
  status: ApplicationStatus;
  matchScore: number | null;
  coverLetter: string | null;
  appliedAt: string;
}
