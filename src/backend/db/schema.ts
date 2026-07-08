import { pgTable, text, varchar, timestamp, boolean, doublePrecision, integer, vector, serial, decimal, jsonb } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').unique().notNull(),
  name: text('name').notNull(),
  password: text('password'),
  role: text('role').notNull(),
  isActive: boolean('isActive').default(true).notNull(),
  emailVerified: boolean('emailVerified').default(false).notNull(),
  mustChangePassword: boolean('mustChangePassword').default(false).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Email Verification Tokens table
export const emailVerificationTokens = pgTable('email_verification_tokens', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  token: text('token').unique().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  usedAt: timestamp('usedAt'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Job Seeker Profiles table
export const jobSeekerProfiles = pgTable('job_seeker_profiles', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  bio: text('bio'),
  location: text('location'),
  phone: text('phone'),
  website: text('website'),
  githubUrl: text('githubUrl'),
  linkedinUrl: text('linkedinUrl'),
  salaryMin: doublePrecision('salaryMin'),
  salaryMax: doublePrecision('salaryMax'),
  jobType: text('jobType'),
  workMode: text('workMode'),
  experienceLevel: text('experienceLevel'),
  isAnonymous: boolean('isAnonymous').default(false).notNull(),
  profileComplete: doublePrecision('profileComplete').default(0).notNull(),
  resumeUrl: text('resumeUrl'),
  resumeJson: text('resumeJson'),
  profileEmbedding: vector('profileEmbedding', { dimensions: 384 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category'),
  description: text('description'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Job Seeker Skills table
export const jobSeekerSkills = pgTable('job_seeker_skills', {
  id: text('id').primaryKey(),
  jobSeekerId: text('jobSeekerId').references(() => jobSeekerProfiles.id).notNull(),
  skillId: text('skillId').references(() => skills.id).notNull(),
  proficiency: text('proficiency'),
  yearsOfExperience: integer('yearsOfExperience'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Employer Profiles table
export const employerProfiles = pgTable('employer_profiles', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  companyName: text('companyName').notNull(),
  companySize: text('companySize'),
  industry: text('industry'),
  website: text('website'),
  logo: text('logo'),
  description: text('description'),
  location: text('location'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

export const jobs = pgTable('jobs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  requirements: text('requirements'),
  responsibilities: text('responsibilities'),
  location: text('location'),
  salaryMin: doublePrecision('salaryMin'),
  salaryMax: doublePrecision('salaryMax'),
  jobType: text('jobType'),
  workMode: text('workMode'),
  experienceLevel: text('experienceLevel'),
  applicationDeadline: timestamp('applicationDeadline'),
  isActive: boolean('isActive').default(true).notNull(),
  views: integer('views').default(0).notNull(),
  employerId: text('employerId').references(() => employerProfiles.id).notNull(),
  jobEmbedding: vector('jobEmbedding', { dimensions: 384 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Job Skills table
export const jobSkills = pgTable('job_skills', {
  id: text('id').primaryKey(),
  jobId: text('jobId').references(() => jobs.id).notNull(),
  skillId: text('skillId').references(() => skills.id).notNull(),
  importance: text('importance'),
});

// Applications table
export const applications = pgTable('applications', {
  id: text('id').primaryKey(),
  jobId: text('jobId').references(() => jobs.id).notNull(),
  jobSeekerId: text('jobSeekerId').references(() => users.id).notNull(),
  status: text('status').default('applied').notNull(),
  coverLetter: text('coverLetter'),
  matchScore: decimal('match_score', { precision: 5, scale: 2 }),
  appliedAt: timestamp('appliedAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Notifications table
export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('isRead').default(false).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Work Experiences table
export const workExperiences = pgTable('work_experiences', {
  id: text('id').primaryKey(),
  jobSeekerId: text('jobSeekerId').references(() => users.id).notNull(),
  company: text('company').notNull(),
  position: text('position').notNull(),
  description: text('description'),
  startDate: timestamp('startDate').notNull(),
  endDate: timestamp('endDate'),
  isCurrent: boolean('isCurrent').default(false).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Education table
export const education = pgTable('education', {
  id: text('id').primaryKey(),
  jobSeekerId: text('jobSeekerId').references(() => users.id).notNull(),
  institution: text('institution').notNull(),
  degree: text('degree').notNull(),
  field: text('field'),
  gpa: doublePrecision('gpa'),
  startDate: timestamp('startDate').notNull(),
  endDate: timestamp('endDate'),
  description: text('description'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Saved Jobs table
export const savedJobs = pgTable('saved_jobs', {
  id: text('id').primaryKey(),
  jobId: text('jobId').references(() => jobs.id).notNull(),
  jobSeekerId: text('jobSeekerId').references(() => users.id).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Search Events table (analytics)
export const searchEvents = pgTable('search_events', {
  id: text('id').primaryKey(),
  userId: text('userId'),
  query: text('query').notNull(),
  filters: text('filters'),
  resultCount: integer('resultCount').notNull().default(0),
  page: integer('page').notNull().default(1),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Refresh Tokens table
export const refreshTokens = pgTable('refresh_tokens', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  token: text('token').unique().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Password Reset Tokens table
export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  token: text('token').unique().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  usedAt: timestamp('usedAt'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Saved Searches table
export const savedSearches = pgTable('saved_searches', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  name: text('name').notNull(),
  query: text('query').notNull(),
  filters: text('filters'), // JSON string of applied search parameters
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Recommendation Events table (for behavioral learning)
export const recommendationEvents = pgTable('recommendation_events', {
  id: text('id').primaryKey(),
  userId: text('userId').references(() => users.id).notNull(),
  jobId: text('jobId').references(() => jobs.id).notNull(),
  eventType: text('eventType').notNull(), // click, save, apply, ignore, dismiss
  matchScore: doublePrecision('matchScore'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// Talent Pool table
export const talentPool = pgTable('talent_pool', {
  id: serial('id').primaryKey(),
  employerId: text('employerId').references(() => users.id),
  candidateId: text('candidateId').references(() => users.id),
  notes: text('notes'),
  status: varchar('status', { length: 50 }).default('saved'),
  matchScore: decimal('matchScore', { precision: 5, scale: 2 }),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: text('userId').references(() => users.id),
  action: varchar('action', { length: 100 }).notNull(),
  entityType: varchar('entityType', { length: 50 }),
  entityId: text('entityId'),
  oldValues: jsonb('oldValues'),
  newValues: jsonb('newValues'),
  ipAddress: varchar('ipAddress', { length: 45 }),
  userAgent: text('userAgent'),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// Interviews table
export const interviews = pgTable('interviews', {
  id: text('id').primaryKey(),
  applicationId: text('applicationId').references(() => applications.id),
  employerId: text('employerId').references(() => users.id).notNull(),
  candidateId: text('candidateId').references(() => users.id).notNull(),
  jobId: text('jobId').references(() => jobs.id),
  candidateName: text('candidateName').notNull(),
  jobTitle: text('jobTitle').notNull(),
  scheduledAt: timestamp('scheduledAt').notNull(),
  type: text('type').notNull().default('video'), // video | phone | onsite
  status: text('status').notNull().default('scheduled'), // scheduled | completed | cancelled | no_show
  meetingLink: text('meetingLink'),
  notes: text('notes'),
  rating: integer('rating'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// User Settings table
export const userSettings = pgTable('user_settings', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  settingKey: text('setting_key').notNull(),
  settingValue: jsonb('setting_value').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Failed Embeddings table
export const failedEmbeddings = pgTable('failed_embeddings', {
  id: text('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  errorMessage: text('error_message').notNull(),
  retryCount: integer('retry_count').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  lastRetryAt: timestamp('last_retry_at'),
});

// Email Failures table
export const emailFailures = pgTable('email_failures', {
  id: serial('id').primaryKey(),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  errorMessage: text('error_message').notNull(),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
});

