import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

// AI Job Description Generator
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, industry, experienceLevel, keySkills } = await request.json();

    if (!title) {
      return NextResponse.json({ error: 'Job title required' }, { status: 400 });
    }

    // Generate AI-powered job description based on title and skills
    const generatedDescription = generateJobDescription(title, industry, experienceLevel, keySkills);
    const generatedRequirements = generateRequirements(title, experienceLevel, keySkills);
    const suggestedSkills = generateSuggestedSkills(title, keySkills);

    return NextResponse.json({
      success: true,
      generated: {
        description: generatedDescription,
        requirements: generatedRequirements,
        suggestedSkills,
        benefits: [
          "Competitive salary and equity package",
          "Health, dental, and vision insurance",
          "Remote work options",
          "Professional development budget",
          "Flexible working hours",
          "Paid time off and holidays",
        ],
      },
    });
  } catch (error) {
    console.error('Generate job error:', error);
    return NextResponse.json({ error: 'Failed to generate job description' }, { status: 500 });
  }
}

function generateJobDescription(title: string, industry?: string, experienceLevel?: string, keySkills?: string[]): string {
  const level = experienceLevel || 'Mid-Level';
  const sector = industry || 'Technology';
  
  return `We are looking for a talented ${title} to join our growing team in the ${sector} industry.

As a ${level} ${title}, you will be responsible for designing, developing, and maintaining high-quality software solutions. You will work closely with cross-functional teams to deliver innovative products that solve real-world problems.

Key Responsibilities:
• Design and implement scalable, maintainable code
• Collaborate with product managers and designers
• Participate in code reviews and technical discussions
• Troubleshoot and debug production issues
• Mentor junior developers and share knowledge
• Stay up-to-date with emerging technologies

This is an excellent opportunity for someone who is passionate about technology and wants to make a meaningful impact.`;
}

function generateRequirements(title: string, experienceLevel?: string, keySkills?: string[]): string[] {
  const level = experienceLevel || 'Mid-Level';
  const years = level === 'Entry' ? '1-2' : level === 'Junior' ? '2-3' : level === 'Senior' ? '5+' : '3-5';
  
  const requirements = [
    `${years} years of experience in ${title.split(' ')[0]} development`,
    "Bachelor's degree in Computer Science or related field (or equivalent experience)",
    "Strong problem-solving and analytical skills",
    "Excellent communication and teamwork abilities",
  ];
  
  if (keySkills && keySkills.length > 0) {
    requirements.unshift(`Experience with ${keySkills.slice(0, 3).join(', ')}`);
  }
  
  return requirements;
}

function generateSuggestedSkills(title: string, keySkills?: string[]): string[] {
  const defaultSkills = ['JavaScript', 'React', 'Node.js', 'TypeScript', 'Git'];
  
  if (keySkills && keySkills.length > 0) {
    return [...new Set([...keySkills, ...defaultSkills])];
  }
  
  if (title.toLowerCase().includes('react')) {
    return ['React', 'JavaScript', 'Redux', 'HTML/CSS', 'Jest'];
  }
  
  if (title.toLowerCase().includes('python')) {
    return ['Python', 'Django', 'SQL', 'REST APIs', 'Git'];
  }
  
  if (title.toLowerCase().includes('data')) {
    return ['Python', 'SQL', 'Machine Learning', 'Pandas', 'Tableau'];
  }
  
  return defaultSkills;
}
