import { pgTable, serial, varchar, text, integer, boolean, timestamp, decimal, jsonb } from 'drizzle-orm/pg-core';

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  passwordHash: varchar('password_hash', { length: 255 }),
  name: varchar('name', { length: 255 }),
  role: varchar('role', { length: 50 }).default('job_seeker'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Job Seeker Profiles
export const jobSeekerProfiles = pgTable('job_seeker_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  bio: text('bio'),
  location: varchar('location', { length: 255 }),
  avatarUrl: text('avatar_url'),
  resumeUrl: text('resume_url'),
  privacyMode: boolean('privacy_mode').default(false),
  portfolioUrl: text('portfolio_url'),
  githubUrl: text('github_url'),
  linkedinUrl: text('linkedin_url'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Skills table
export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).unique().notNull(),
  category: varchar('category', { length: 100 }),
  embedding: text('embedding'),
});

// User Skills
export const userSkills = pgTable('user_skills', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  skillId: integer('skill_id').references(() => skills.id),
  proficiency: varchar('proficiency', { length: 50 }),
  yearsOfExperience: decimal('years_of_experience'),
});

// Jobs table
export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  employerId: integer('employer_id').references(() => users.id),
  title: varchar('title', { length: 255 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  description: text('description'),
  location: varchar('location', { length: 255 }),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  jobType: varchar('job_type', { length: 100 }),
  experienceLevel: varchar('experience_level', { length: 50 }),
  isActive: boolean('is_active').default(true),
  applicationDeadline: timestamp('application_deadline'),
  embedding: text('embedding'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Job Skills
export const jobSkills = pgTable('job_skills', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id),
  skillId: integer('skill_id').references(() => skills.id),
  importance: varchar('importance', { length: 50 }),
});

// Applications
export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id),
  seekerId: integer('seeker_id').references(() => users.id),
  status: varchar('status', { length: 50 }).default('applied'),
  matchScore: decimal('match_score', { precision: 5, scale: 2 }),
  coverLetter: text('cover_letter'),
  appliedAt: timestamp('applied_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  title: varchar('title', { length: 255 }),
  message: text('message'),
  type: varchar('type', { length: 50 }),
  isRead: boolean('is_read').default(false),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Work Experience
export const workExperiences = pgTable('work_experiences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  company: varchar('company', { length: 255 }),
  position: varchar('position', { length: 255 }),
  location: varchar('location', { length: 255 }),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  current: boolean('current').default(false),
  description: text('description'),
});

// Education
export const education = pgTable('education', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  institution: varchar('institution', { length: 255 }),
  degree: varchar('degree', { length: 255 }),
  field: varchar('field', { length: 255 }),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  current: boolean('current').default(false),
});
