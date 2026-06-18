export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';
import pdf from 'pdf-parse';
import { storageService } from '@backend/lib/storage';

const sql = neon(process.env.DATABASE_URL!);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'resumes');

// Tech skill taxonomy for keyword extraction
const TECH_SKILLS = [
  'javascript', 'typescript', 'react', 'node', 'express', 'next.js',
  'python', 'django', 'fastapi', 'flask', 'java', 'spring boot',
  'c++', 'c#', 'dotnet', 'go', 'golang', 'rust', 'ruby', 'rails',
  'php', 'laravel', 'sql', 'postgres', 'postgresql', 'mongodb', 'mysql',
  'redis', 'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'ci/cd',
  'git', 'html', 'css', 'tailwind', 'sass', 'graphql', 'rest api',
  'machine learning', 'ml', 'deep learning', 'data science', 'analytics'
];

interface StructuredResume {
  textLength: number;
  wordCount: number;
  extractedSkills: string[];
  extractedExperience: string[];
  educationLevel: string;
  insights: string[];
}

function parseResumeText(text: string): StructuredResume {
  const lower = text.toLowerCase();
  const words = lower.split(/[\s\W]+/);
  
  // Extract skills
  const extractedSkills = TECH_SKILLS.filter(skill => {
    // Exact word matching or substring for multi-word skills
    if (skill.includes(' ')) {
      return lower.includes(skill);
    }
    return words.includes(skill);
  });

  // Extract experience keywords
  const extractedExperience: string[] = [];
  if (lower.includes('experience') || lower.includes('work history')) {
    const lines = text.split('\n');
    for (const line of lines) {
      if (/years?\s+of\s+experience|experience|developer|engineer|intern/i.test(line) && line.length < 100) {
        extractedExperience.push(line.trim());
      }
    }
  }

  // Identify education level
  let educationLevel = 'High School';
  if (lower.includes('phd') || lower.includes('ph.d') || lower.includes('doctorate')) {
    educationLevel = 'PhD';
  } else if (lower.includes('master') || lower.includes('m.s') || lower.includes('msc')) {
    educationLevel = 'Master\'s Degree';
  } else if (lower.includes('bachelor') || lower.includes('b.s') || lower.includes('bsc') || lower.includes('degree in')) {
    educationLevel = 'Bachelor\'s Degree';
  } else if (lower.includes('diploma') || lower.includes('associate')) {
    educationLevel = 'Diploma / Associate Degree';
  }

  // Generate AI Insights & Recommendations
  const insights: string[] = [];
  if (extractedSkills.length < 5) {
    insights.push('Add more specific technical skills. Your resume has limited keywords, which might affect semantic AI matchmaking.');
  } else {
    insights.push(`Strong skills coverage with ${extractedSkills.length} core keywords identified.`);
  }

  if (text.length < 500) {
    insights.push('Your resume content is very short. Expand on your project descriptions, impact, and engineering contributions.');
  } else {
    insights.push('Excellent level of details and descriptive project experiences.');
  }

  if (!lower.includes('github') && !lower.includes('portfolio')) {
    insights.push('Add links to GitHub or a personal portfolio site to dramatically improve recruiter trust and technical visibility.');
  }

  if (!lower.includes('project') && !lower.includes('accomplishment')) {
    insights.push('Highlight specific case-studies or open-source projects to showcase real-world implementation capabilities.');
  }

  return {
    textLength: text.length,
    wordCount: words.length,
    extractedSkills,
    extractedExperience: extractedExperience.slice(0, 5),
    educationLevel,
    insights
  };
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('resume') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided. Use field name "resume".' }, { status: 400 });
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are accepted' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File size must not exceed 5 MB' }, { status: 400 });
    }

    // Generate unique filename
    const ext = '.pdf';
    const filename = `${user.id}_${randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let resumeUrl = '';

    const storageResult = await storageService.uploadFile(user.id, filename, buffer, file.type);
    if (storageResult) {
      resumeUrl = storageResult.fileUrl;
    } else {
      // Local fallback: ensure upload directory exists and save file
      await mkdir(UPLOAD_DIR, { recursive: true });
      const filePath = join(UPLOAD_DIR, filename);
      await writeFile(filePath, buffer);
      resumeUrl = `/uploads/resumes/${filename}`;
    }

    // PDF text extraction and analysis using pdf-parse
    console.log('Extracting text from PDF resume...');
    let structuredResume: StructuredResume | null = null;
    try {
      const pdfData = await pdf(buffer);
      structuredResume = parseResumeText(pdfData.text);
      console.log('PDF text successfully parsed and structured.');
    } catch (parseErr) {
      console.warn('Failed to parse PDF resume text:', parseErr);
    }

    const resumeJsonStr = structuredResume ? JSON.stringify(structuredResume) : null;

    // Update resumeUrl and resumeJson — try Drizzle camelCase, then legacy snake_case
    try {
      await sql`
        UPDATE job_seeker_profiles
        SET "resumeUrl" = ${resumeUrl},
            "resumeJson" = ${resumeJsonStr},
            "updatedAt" = NOW()
        WHERE "userId" = ${user.id}
      `;
    } catch {
      await sql`
        UPDATE job_seeker_profiles
        SET resume_url = ${resumeUrl},
            resume_json = ${resumeJsonStr},
            updated_at = NOW()
        WHERE user_id = ${user.id}
      `;
    }

    return NextResponse.json({ 
      resumeUrl,
      parsedData: structuredResume
    });
  } catch (error) {
    console.error('Resume upload error:', error);
    return NextResponse.json({ error: 'Failed to upload and parse resume' }, { status: 500 });
  }
}
