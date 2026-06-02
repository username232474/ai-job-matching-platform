import { Queue } from 'bullmq';
import { getRedisConnectionConfig } from './redis';

// Queue names
export const QUEUE_NAMES = {
  EMBEDDING_GENERATION: 'embedding-generation',
  RESUME_PARSING: 'resume-parsing',
  RECOMMENDATION_UPDATE: 'recommendation-update',
  BEHAVIORAL_LEARNING: 'behavioral-learning',
  NOTIFICATIONS: 'notifications',
  ANALYTICS: 'analytics',
} as const;

// Lazy queue factory — only creates a connection when called, not at module load
export function createQueue(name: string) {
  if (!process.env.REDIS_URL) {
    // Return a stub queue that no-ops when Redis is not configured
    return null;
  }
  return new Queue(name, { connection: getRedisConnectionConfig() });
}

// Lazy singletons — only instantiated when first accessed
let _embeddingQueue: Queue | null | undefined;
let _resumeParsingQueue: Queue | null | undefined;
let _recommendationQueue: Queue | null | undefined;
let _behavioralLearningQueue: Queue | null | undefined;
let _notificationQueue: Queue | null | undefined;
let _analyticsQueue: Queue | null | undefined;

export const getEmbeddingQueue = () => _embeddingQueue ?? (_embeddingQueue = createQueue(QUEUE_NAMES.EMBEDDING_GENERATION));
export const getResumeParsingQueue = () => _resumeParsingQueue ?? (_resumeParsingQueue = createQueue(QUEUE_NAMES.RESUME_PARSING));
export const getRecommendationQueue = () => _recommendationQueue ?? (_recommendationQueue = createQueue(QUEUE_NAMES.RECOMMENDATION_UPDATE));
export const getBehavioralLearningQueue = () => _behavioralLearningQueue ?? (_behavioralLearningQueue = createQueue(QUEUE_NAMES.BEHAVIORAL_LEARNING));
export const getNotificationQueue = () => _notificationQueue ?? (_notificationQueue = createQueue(QUEUE_NAMES.NOTIFICATIONS));
export const getAnalyticsQueue = () => _analyticsQueue ?? (_analyticsQueue = createQueue(QUEUE_NAMES.ANALYTICS));

// Job types
export interface EmbeddingJob {
  type: 'profile' | 'job';
  entityId: string;
  data: any;
}

export interface ResumeParsingJob {
  resumeId: string;
  userId: string;
  resumeUrl: string;
}

export interface RecommendationJob {
  userId: string;
  jobId?: string;
  forceUpdate?: boolean;
}

export interface BehavioralLearningJob {
  userId: string;
  eventType: 'click' | 'save' | 'apply' | 'ignore' | 'dismiss';
  jobId: string;
  matchScore?: number;
}

export interface NotificationJob {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: any;
}

export interface AnalyticsJob {
  eventType: string;
  userId?: string;
  jobId?: string;
  data: any;
}
