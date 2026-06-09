/**
 * Resume Intelligence Service
 * Handles OCR, parsing, and skill extraction from resumes
 */

import pdf from 'pdf-parse';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';

export interface ParsedResume {
  text: string;
  metadata: {
    pages: number;
    info: any;
  };
}

export interface ExtractedResumeData {
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills: string[];
  experience: Array<{
    company: string;
    position: string;
    startDate?: string;
    endDate?: string;
    description?: string;
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field?: string;
    startDate?: string;
    endDate?: string;
  }>;
}

/**
 * Parse PDF resume and extract text
 */
export async function parseResumePDF(buffer: Buffer): Promise<ParsedResume> {
  try {
    const data = await pdf(buffer);
    return {
      text: data.text,
      metadata: {
        pages: data.numpages,
        info: data.info,
      },
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to parse PDF resume');
  }
}

/**
 * Extract structured data from resume text
 * This is a simplified extraction - in production, use NLP/ML models
 */
export function extractResumeData(text: string): ExtractedResumeData {
  const result: ExtractedResumeData = {
    skills: [],
    experience: [],
    education: [],
  };

  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);

  // Extract email
  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  if (emailMatch) {
    result.email = emailMatch[0];
  }

  // Extract phone
  const phoneMatch = text.match(/[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}/);
  if (phoneMatch) {
    result.phone = phoneMatch[0];
  }

  // Extract skills (common tech skills)
  const commonSkills = [
    'javascript', 'js', 'typescript', 'ts', 'python', 'java', 'c++', 'c#', 'go', 'golang', 'rust',
    'react', 'reactjs', 'react.js', 'angular', 'vue', 'vuejs', 'nextjs', 'next.js', 'nodejs', 'node', 'express', 'django', 'flask',
    'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch',
    'docker', 'kubernetes', 'aws', 'azure', 'gcp',
    'git', 'ci/cd', 'agile', 'scrum',
    'machine learning', 'artificial intelligence', 'ai', 'data science', 'analytics',
    'html', 'css', 'tailwind', 'sass', 'webpack',
    'linux', 'unix', 'bash', 'shell',
  ];

  const lowerText = text.toLowerCase();
  commonSkills.forEach(skill => {
    if (lowerText.includes(skill.toLowerCase())) {
      const canonical = canonicalizeSkillName(skill);
      if (canonical && !result.skills.includes(canonical)) {
        result.skills.push(canonical);
      }
    }
  });

  // Extract experience (simplified pattern matching)
  const experienceSection = extractSection(text, ['experience', 'work history', 'employment']);
  if (experienceSection) {
    const expMatches = experienceSection.match(/([A-Z][^,]+)\s+at\s+([A-Z][^,]+)/gi);
    if (expMatches) {
      expMatches.forEach(match => {
        const parts = match.split(/\s+at\s+/i);
        if (parts.length === 2) {
          result.experience.push({
            position: parts[0].trim(),
            company: parts[1].trim(),
          });
        }
      });
    }
  }

  // Extract education (simplified pattern matching)
  const educationSection = extractSection(text, ['education', 'academic', 'degree']);
  if (educationSection) {
    const eduMatches = educationSection.match(/([A-Z][^,]+(?:\s+[A-Z][^,]+)*)\s+(?:at|from|in)\s+([A-Z][^,]+)/gi);
    if (eduMatches) {
      eduMatches.forEach(match => {
        const parts = match.split(/\s+(?:at|from|in)\s+/i);
        if (parts.length === 2) {
          result.education.push({
            degree: parts[0].trim(),
            institution: parts[1].trim(),
          });
        }
      });
    }
  }

  return result;
}

/**
 * Extract a section from resume text based on keywords
 */
function extractSection(text: string, keywords: string[]): string | null {
  const lowerText = text.toLowerCase();
  let startIndex = -1;

  for (const keyword of keywords) {
    const index = lowerText.indexOf(keyword.toLowerCase());
    if (index !== -1 && (startIndex === -1 || index < startIndex)) {
      startIndex = index;
    }
  }

  if (startIndex === -1) return null;

  // Find the end of the section (next major heading or end of text)
  const sectionText = text.substring(startIndex);
  const lines = sectionText.split('\n');
  
  let endIndex = lines.length;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    // Check if this line looks like a section header
    if (line.length > 0 && line === line.toUpperCase() && line.length < 50) {
      endIndex = i;
      break;
    }
  }

  return lines.slice(0, endIndex).join('\n');
}

/**
 * Generate resume embedding for semantic search
 */
export async function generateResumeEmbedding(resumeText: string): Promise<number[]> {
  const { generateEmbedding } = await import('@/lib/matching/embeddings');
  return generateEmbedding(resumeText);
}

/**
 * Calculate resume completeness score
 */
export function calculateResumeCompleteness(data: ExtractedResumeData): number {
  let score = 0;
  const maxScore = 100;

  // Basic info (30 points)
  if (data.fullName) score += 10;
  if (data.email) score += 10;
  if (data.phone) score += 5;
  if (data.location) score += 5;

  // Skills (20 points)
  if (data.skills.length > 0) {
    score += Math.min(20, data.skills.length * 2);
  }

  // Experience (25 points)
  if (data.experience.length > 0) {
    score += Math.min(25, data.experience.length * 8);
  }

  // Education (15 points)
  if (data.education.length > 0) {
    score += Math.min(15, data.education.length * 8);
  }

  // Summary (10 points)
  if (data.summary && data.summary.length > 50) {
    score += 10;
  }

  return Math.min(maxScore, score);
}
