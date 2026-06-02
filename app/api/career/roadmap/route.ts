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

// Career paths data
const careerPaths = {
  'Software Engineer': {
    levels: [
      { title: 'Junior Software Engineer', yearsMin: 0, yearsMax: 2, skills: ['Programming basics', 'Version control', 'Debugging'] },
      { title: 'Software Engineer', yearsMin: 2, yearsMax: 5, skills: ['System design', 'Testing', 'Code review'] },
      { title: 'Senior Software Engineer', yearsMin: 5, yearsMax: 8, skills: ['Architecture', 'Mentoring', 'Technical leadership'] },
      { title: 'Lead Software Engineer', yearsMin: 8, yearsMax: 12, skills: ['Team management', 'Strategic planning', 'Cross-team collaboration'] },
      { title: 'Principal Engineer', yearsMin: 12, yearsMax: 99, skills: ['Technical vision', 'Innovation', 'Industry influence'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 60000, max: 85000 },
      { level: 'Mid', min: 85000, max: 120000 },
      { level: 'Senior', min: 120000, max: 160000 },
      { level: 'Lead', min: 160000, max: 200000 },
      { level: 'Principal', min: 200000, max: 250000 },
    ],
  },
  'Data Scientist': {
    levels: [
      { title: 'Junior Data Analyst', yearsMin: 0, yearsMax: 2, skills: ['SQL', 'Statistics', 'Data visualization'] },
      { title: 'Data Scientist', yearsMin: 2, yearsMax: 5, skills: ['Machine learning', 'Python', 'A/B testing'] },
      { title: 'Senior Data Scientist', yearsMin: 5, yearsMax: 8, skills: ['Deep learning', 'Big data', 'Model deployment'] },
      { title: 'Lead Data Scientist', yearsMin: 8, yearsMax: 12, skills: ['Research', 'Team leadership', 'ML strategy'] },
      { title: 'Principal Data Scientist', yearsMin: 12, yearsMax: 99, skills: ['AI innovation', 'Cross-functional leadership'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 65000, max: 90000 },
      { level: 'Mid', min: 90000, max: 130000 },
      { level: 'Senior', min: 130000, max: 170000 },
      { level: 'Lead', min: 170000, max: 210000 },
      { level: 'Principal', min: 210000, max: 270000 },
    ],
  },
  'Product Manager': {
    levels: [
      { title: 'Associate Product Manager', yearsMin: 0, yearsMax: 2, skills: ['Market research', 'User stories', 'Agile'] },
      { title: 'Product Manager', yearsMin: 2, yearsMax: 5, skills: ['Product strategy', 'Roadmap planning', 'Stakeholder management'] },
      { title: 'Senior Product Manager', yearsMin: 5, yearsMax: 8, skills: ['Data-driven decisions', 'Go-to-market strategy'] },
      { title: 'Lead Product Manager', yearsMin: 8, yearsMax: 12, skills: ['Product leadership', 'Team management'] },
      { title: 'Director of Product', yearsMin: 12, yearsMax: 99, skills: ['Product vision', 'Portfolio management'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 70000, max: 95000 },
      { level: 'Mid', min: 95000, max: 135000 },
      { level: 'Senior', min: 135000, max: 175000 },
      { level: 'Lead', min: 175000, max: 220000 },
      { level: 'Director', min: 220000, max: 280000 },
    ],
  },
};

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's skills and experience
    const userSkills = await sql`
      SELECT s.name, us.proficiency, us.years_of_experience
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ${user.id}
    `;

    // Calculate total experience
    const experience = await sql`
      SELECT COALESCE(SUM(years_of_experience), 0) as total_years
      FROM user_skills
      WHERE user_id = ${user.id}
    `;
    const totalYears = parseFloat(experience[0]?.total_years) || 0;

    // Detect career path based on skills
    let detectedPath = 'Software Engineer';
    const skillNames = userSkills.map(s => s.name.toLowerCase());
    
    if (skillNames.some(s => ['python', 'machine learning', 'tensorflow', 'pytorch', 'data science'].includes(s))) {
      detectedPath = 'Data Scientist';
    } else if (skillNames.some(s => ['product management', 'agile', 'scrum', 'roadmap', 'user stories'].includes(s))) {
      detectedPath = 'Product Manager';
    }

    const careerPath = careerPaths[detectedPath as keyof typeof careerPaths];
    
    // Determine current level
    let currentLevel = null;
    let nextLevel = null;
    
    for (let i = 0; i < careerPath.levels.length; i++) {
      const level = careerPath.levels[i];
      if (totalYears >= level.yearsMin && totalYears < level.yearsMax) {
        currentLevel = { ...level, index: i };
        nextLevel = careerPath.levels[i + 1] || null;
        break;
      }
    }

    // Calculate years to next level
    const yearsToNext = nextLevel ? Math.max(0, nextLevel.yearsMin - totalYears) : 0;

    // Get missing skills for next level
    let missingSkills: string[] = [];
    if (nextLevel) {
      missingSkills = nextLevel.skills.filter(
        skill => !skillNames.some(s => s.includes(skill.toLowerCase()))
      );
    }

    // Generate learning recommendations
    const recommendations = missingSkills.map(skill => ({
      skill,
      courses: [
        { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(skill)}` },
        { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(skill)}` },
      ],
      estimatedTime: `${Math.floor(Math.random() * 4) + 2} weeks`,
    }));

    // Get salary information
    const salaryRange = careerPath.salaryRanges[currentLevel?.index || 0] || careerPath.salaryRanges[0];

    return NextResponse.json({
      success: true,
      careerPath: {
        name: detectedPath,
        currentLevel: currentLevel ? {
          title: currentLevel.title,
          yearsRequired: currentLevel.yearsMin,
          skills: currentLevel.skills,
        } : null,
        nextLevel: nextLevel ? {
          title: nextLevel.title,
          yearsRequired: nextLevel.yearsMin,
          skills: nextLevel.skills,
          yearsToReach: yearsToNext,
        } : null,
        missingSkills,
        recommendations,
        salaryRange: {
          current: salaryRange,
          next: nextLevel && currentLevel ? careerPath.salaryRanges[currentLevel.index + 1] : null,
        },
        timeline: careerPath.levels.map(level => ({
          ...level,
          isAchieved: totalYears >= level.yearsMin,
        })),
      },
    });
  } catch (error) {
    console.error('Career roadmap error:', error);
    return NextResponse.json({ error: 'Failed to generate career roadmap' }, { status: 500 });
  }
}
