import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { getUserSkills } from '@backend/lib/skills/queries';

const SECRET = process.env.JWT_SECRET || 'secret';

// ETB salary multiplier (1 USD ≈ 55 ETB)
const ETB = 55;

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

// Career paths data — salaries in ETB
const careerPaths: Record<string, {
  levels: Array<{ title: string; yearsMin: number; yearsMax: number; skills: string[] }>;
  salaryRanges: Array<{ level: string; min: number; max: number }>;
}> = {
  'Software Engineer': {
    levels: [
      { title: 'Junior Software Engineer', yearsMin: 0, yearsMax: 2, skills: ['Programming basics', 'Version control', 'Debugging'] },
      { title: 'Software Engineer', yearsMin: 2, yearsMax: 5, skills: ['System design', 'Testing', 'Code review'] },
      { title: 'Senior Software Engineer', yearsMin: 5, yearsMax: 8, skills: ['Architecture', 'Mentoring', 'Technical leadership'] },
      { title: 'Lead Software Engineer', yearsMin: 8, yearsMax: 12, skills: ['Team management', 'Strategic planning', 'Cross-team collaboration'] },
      { title: 'Principal Engineer', yearsMin: 12, yearsMax: 99, skills: ['Technical vision', 'Innovation', 'Industry influence'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 60000 * ETB, max: 85000 * ETB },
      { level: 'Mid', min: 85000 * ETB, max: 120000 * ETB },
      { level: 'Senior', min: 120000 * ETB, max: 160000 * ETB },
      { level: 'Lead', min: 160000 * ETB, max: 200000 * ETB },
      { level: 'Principal', min: 200000 * ETB, max: 250000 * ETB },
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
      { level: 'Junior', min: 65000 * ETB, max: 90000 * ETB },
      { level: 'Mid', min: 90000 * ETB, max: 130000 * ETB },
      { level: 'Senior', min: 130000 * ETB, max: 170000 * ETB },
      { level: 'Lead', min: 170000 * ETB, max: 210000 * ETB },
      { level: 'Principal', min: 210000 * ETB, max: 270000 * ETB },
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
      { level: 'Junior', min: 70000 * ETB, max: 95000 * ETB },
      { level: 'Mid', min: 95000 * ETB, max: 135000 * ETB },
      { level: 'Senior', min: 135000 * ETB, max: 175000 * ETB },
      { level: 'Lead', min: 175000 * ETB, max: 220000 * ETB },
      { level: 'Director', min: 220000 * ETB, max: 280000 * ETB },
    ],
  },
  'Frontend Developer': {
    levels: [
      { title: 'Junior Frontend Developer', yearsMin: 0, yearsMax: 2, skills: ['HTML', 'CSS', 'JavaScript', 'React basics'] },
      { title: 'Frontend Developer', yearsMin: 2, yearsMax: 5, skills: ['TypeScript', 'React/Vue/Angular', 'State management', 'Testing'] },
      { title: 'Senior Frontend Developer', yearsMin: 5, yearsMax: 8, skills: ['Performance optimization', 'Accessibility', 'Design systems'] },
      { title: 'Lead Frontend Developer', yearsMin: 8, yearsMax: 12, skills: ['Frontend architecture', 'Cross-team standards', 'Mentoring'] },
      { title: 'Principal Frontend Engineer', yearsMin: 12, yearsMax: 99, skills: ['Technical vision', 'Platform strategy', 'Industry influence'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 55000 * ETB, max: 80000 * ETB },
      { level: 'Mid', min: 80000 * ETB, max: 115000 * ETB },
      { level: 'Senior', min: 115000 * ETB, max: 155000 * ETB },
      { level: 'Lead', min: 155000 * ETB, max: 195000 * ETB },
      { level: 'Principal', min: 195000 * ETB, max: 245000 * ETB },
    ],
  },
  'Backend Developer': {
    levels: [
      { title: 'Junior Backend Developer', yearsMin: 0, yearsMax: 2, skills: ['REST APIs', 'Databases', 'Node.js or Python or Java'] },
      { title: 'Backend Developer', yearsMin: 2, yearsMax: 5, skills: ['Microservices', 'Caching', 'Message queues', 'Testing'] },
      { title: 'Senior Backend Developer', yearsMin: 5, yearsMax: 8, skills: ['Distributed systems', 'Performance tuning', 'Security'] },
      { title: 'Lead Backend Developer', yearsMin: 8, yearsMax: 12, skills: ['Architecture design', 'Team leadership', 'API strategy'] },
      { title: 'Principal Backend Engineer', yearsMin: 12, yearsMax: 99, skills: ['Platform vision', 'Scalability strategy', 'Cross-org leadership'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 58000 * ETB, max: 82000 * ETB },
      { level: 'Mid', min: 82000 * ETB, max: 118000 * ETB },
      { level: 'Senior', min: 118000 * ETB, max: 158000 * ETB },
      { level: 'Lead', min: 158000 * ETB, max: 200000 * ETB },
      { level: 'Principal', min: 200000 * ETB, max: 250000 * ETB },
    ],
  },
  'DevOps Engineer': {
    levels: [
      { title: 'Junior DevOps Engineer', yearsMin: 0, yearsMax: 2, skills: ['Linux', 'Bash scripting', 'CI/CD basics', 'Docker'] },
      { title: 'DevOps Engineer', yearsMin: 2, yearsMax: 5, skills: ['Kubernetes', 'Terraform', 'AWS/GCP/Azure', 'Monitoring'] },
      { title: 'Senior DevOps Engineer', yearsMin: 5, yearsMax: 8, skills: ['Platform engineering', 'SRE practices', 'Cost optimization'] },
      { title: 'Lead DevOps Engineer', yearsMin: 8, yearsMax: 12, skills: ['Infrastructure strategy', 'Security posture', 'Team leadership'] },
      { title: 'Principal DevOps/SRE', yearsMin: 12, yearsMax: 99, skills: ['Platform vision', 'Cloud architecture', 'FinOps'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 62000 * ETB, max: 87000 * ETB },
      { level: 'Mid', min: 87000 * ETB, max: 125000 * ETB },
      { level: 'Senior', min: 125000 * ETB, max: 165000 * ETB },
      { level: 'Lead', min: 165000 * ETB, max: 205000 * ETB },
      { level: 'Principal', min: 205000 * ETB, max: 260000 * ETB },
    ],
  },
  'UX Designer': {
    levels: [
      { title: 'Junior UX Designer', yearsMin: 0, yearsMax: 2, skills: ['Figma', 'Wireframing', 'User research basics', 'Prototyping'] },
      { title: 'UX Designer', yearsMin: 2, yearsMax: 5, skills: ['Design systems', 'Usability testing', 'Information architecture'] },
      { title: 'Senior UX Designer', yearsMin: 5, yearsMax: 8, skills: ['Service design', 'UX strategy', 'Cross-functional collaboration'] },
      { title: 'Lead UX Designer', yearsMin: 8, yearsMax: 12, skills: ['Design leadership', 'Mentoring', 'Product strategy'] },
      { title: 'Head of UX / Principal Designer', yearsMin: 12, yearsMax: 99, skills: ['Design vision', 'Org-wide standards', 'Executive communication'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 52000 * ETB, max: 75000 * ETB },
      { level: 'Mid', min: 75000 * ETB, max: 110000 * ETB },
      { level: 'Senior', min: 110000 * ETB, max: 150000 * ETB },
      { level: 'Lead', min: 150000 * ETB, max: 190000 * ETB },
      { level: 'Principal', min: 190000 * ETB, max: 240000 * ETB },
    ],
  },
  'QA Engineer': {
    levels: [
      { title: 'Junior QA Engineer', yearsMin: 0, yearsMax: 2, skills: ['Manual testing', 'Test case writing', 'Bug reporting'] },
      { title: 'QA Engineer', yearsMin: 2, yearsMax: 5, skills: ['Test automation', 'Selenium/Playwright', 'API testing', 'CI integration'] },
      { title: 'Senior QA Engineer', yearsMin: 5, yearsMax: 8, skills: ['Test strategy', 'Performance testing', 'Security testing'] },
      { title: 'Lead QA Engineer', yearsMin: 8, yearsMax: 12, skills: ['QA team leadership', 'Quality processes', 'Release management'] },
      { title: 'QA Architect / Head of Quality', yearsMin: 12, yearsMax: 99, skills: ['Quality vision', 'Platform testing strategy', 'Cross-org alignment'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 50000 * ETB, max: 72000 * ETB },
      { level: 'Mid', min: 72000 * ETB, max: 105000 * ETB },
      { level: 'Senior', min: 105000 * ETB, max: 140000 * ETB },
      { level: 'Lead', min: 140000 * ETB, max: 180000 * ETB },
      { level: 'Principal', min: 180000 * ETB, max: 225000 * ETB },
    ],
  },
  'Mobile Developer': {
    levels: [
      { title: 'Junior Mobile Developer', yearsMin: 0, yearsMax: 2, skills: ['React Native or Flutter', 'Mobile UI', 'REST APIs', 'State management'] },
      { title: 'Mobile Developer', yearsMin: 2, yearsMax: 5, skills: ['Native modules', 'Offline support', 'Push notifications', 'App Store deployment'] },
      { title: 'Senior Mobile Developer', yearsMin: 5, yearsMax: 8, skills: ['Performance profiling', 'Architecture patterns', 'CI/CD for mobile'] },
      { title: 'Lead Mobile Developer', yearsMin: 8, yearsMax: 12, skills: ['Mobile platform strategy', 'Team leadership', 'Cross-platform expertise'] },
      { title: 'Principal Mobile Engineer', yearsMin: 12, yearsMax: 99, skills: ['Mobile vision', 'Org-wide standards', 'Innovation leadership'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 55000 * ETB, max: 80000 * ETB },
      { level: 'Mid', min: 80000 * ETB, max: 115000 * ETB },
      { level: 'Senior', min: 115000 * ETB, max: 155000 * ETB },
      { level: 'Lead', min: 155000 * ETB, max: 195000 * ETB },
      { level: 'Principal', min: 195000 * ETB, max: 245000 * ETB },
    ],
  },
  'Cybersecurity Engineer': {
    levels: [
      { title: 'Junior Security Analyst', yearsMin: 0, yearsMax: 2, skills: ['Network fundamentals', 'Security monitoring', 'Vulnerability scanning', 'CompTIA Security+'] },
      { title: 'Cybersecurity Engineer', yearsMin: 2, yearsMax: 5, skills: ['Penetration testing', 'SIEM tools', 'Incident response', 'CISSP/CEH'] },
      { title: 'Senior Cybersecurity Engineer', yearsMin: 5, yearsMax: 8, skills: ['Threat modeling', 'Zero trust architecture', 'Cloud security'] },
      { title: 'Lead Security Engineer', yearsMin: 8, yearsMax: 12, skills: ['Security architecture', 'Team leadership', 'Compliance (ISO 27001, SOC2)'] },
      { title: 'Principal Security Engineer / CISO', yearsMin: 12, yearsMax: 99, skills: ['Security strategy', 'Executive communication', 'Risk governance'] },
    ],
    salaryRanges: [
      { level: 'Junior', min: 65000 * ETB, max: 92000 * ETB },
      { level: 'Mid', min: 92000 * ETB, max: 135000 * ETB },
      { level: 'Senior', min: 135000 * ETB, max: 175000 * ETB },
      { level: 'Lead', min: 175000 * ETB, max: 220000 * ETB },
      { level: 'Principal', min: 220000 * ETB, max: 280000 * ETB },
    ],
  },
};

// Fuzzy/keyword matching — maps skill keywords to career path names
function detectCareerPath(skillNames: string[]): string {
  const joined = skillNames.join(' ');

  // Cybersecurity
  if (skillNames.some(s => ['cybersecurity', 'security', 'pentest', 'siem', 'cissp', 'ceh', 'vulnerability', 'firewall', 'soc'].some(k => s.includes(k)))) {
    return 'Cybersecurity Engineer';
  }
  // DevOps
  if (skillNames.some(s => ['docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'ci/cd', 'devops', 'aws', 'gcp', 'azure', 'helm'].some(k => s.includes(k)))) {
    return 'DevOps Engineer';
  }
  // UX/UI Design
  if (skillNames.some(s => ['figma', 'sketch', 'ux', 'ui design', 'user research', 'wireframe', 'prototyping', 'design system'].some(k => s.includes(k)))) {
    return 'UX Designer';
  }
  // Mobile
  if (skillNames.some(s => ['react native', 'flutter', 'swift', 'kotlin', 'ios', 'android', 'mobile'].some(k => s.includes(k)))) {
    return 'Mobile Developer';
  }
  // QA
  if (skillNames.some(s => ['selenium', 'cypress', 'playwright', 'jest', 'testing', 'qa', 'quality assurance', 'test automation'].some(k => s.includes(k)))) {
    return 'QA Engineer';
  }
  // Frontend
  if (skillNames.some(s => ['react', 'vue', 'angular', 'css', 'html', 'frontend', 'next.js', 'nuxt', 'svelte', 'tailwind'].some(k => s.includes(k)))) {
    return 'Frontend Developer';
  }
  // Backend
  if (skillNames.some(s => ['node.js', 'express', 'django', 'spring', 'fastapi', 'graphql', 'backend', 'postgresql', 'mysql', 'mongodb'].some(k => s.includes(k)))) {
    return 'Backend Developer';
  }
  // Data Science
  if (skillNames.some(s => ['python', 'machine learning', 'tensorflow', 'pytorch', 'data science', 'pandas', 'numpy', 'scikit'].some(k => s.includes(k)))) {
    return 'Data Scientist';
  }
  // Product Management
  if (skillNames.some(s => ['product management', 'agile', 'scrum', 'roadmap', 'user stories', 'okr', 'jira'].some(k => s.includes(k)))) {
    return 'Product Manager';
  }

  return 'Software Engineer';
}

// Generate a generic 5-level roadmap from job market data
async function generateGenericRoadmap(jobTitle: string) {
  try {
    // Query top skills from active jobs matching the keyword
    const rows = await sql`
      SELECT s.name, COUNT(*)::int AS demand
      FROM job_skills js
      JOIN jobs j ON j.id = js."jobId"
      JOIN skills s ON s.id = js."skillId"
      WHERE j."isActive" = true
        AND LOWER(j.title) LIKE ${'%' + jobTitle.toLowerCase() + '%'}
      GROUP BY s.name
      ORDER BY demand DESC
      LIMIT 25
    `;

    const skills = rows.map(r => String(r.name));
    const chunk = Math.ceil(skills.length / 5) || 1;

    return {
      levels: [
        { title: `Entry-level ${jobTitle}`, yearsMin: 0, yearsMax: 2, skills: skills.slice(0, chunk) },
        { title: `${jobTitle}`, yearsMin: 2, yearsMax: 5, skills: skills.slice(chunk, chunk * 2) },
        { title: `Mid-level ${jobTitle}`, yearsMin: 5, yearsMax: 8, skills: skills.slice(chunk * 2, chunk * 3) },
        { title: `Senior ${jobTitle}`, yearsMin: 8, yearsMax: 12, skills: skills.slice(chunk * 3, chunk * 4) },
        { title: `Lead / Principal ${jobTitle}`, yearsMin: 12, yearsMax: 99, skills: skills.slice(chunk * 4) },
      ],
      salaryRanges: [
        { level: 'Entry', min: 45000 * ETB, max: 70000 * ETB },
        { level: 'Mid', min: 70000 * ETB, max: 110000 * ETB },
        { level: 'Senior', min: 110000 * ETB, max: 150000 * ETB },
        { level: 'Lead', min: 150000 * ETB, max: 190000 * ETB },
        { level: 'Principal', min: 190000 * ETB, max: 240000 * ETB },
      ],
    };
  } catch {
    // Fallback if DB query fails
    return {
      levels: [
        { title: `Entry-level ${jobTitle}`, yearsMin: 0, yearsMax: 2, skills: ['Core fundamentals', 'Communication', 'Problem solving'] },
        { title: jobTitle, yearsMin: 2, yearsMax: 5, skills: ['Domain expertise', 'Collaboration', 'Project management'] },
        { title: `Mid-level ${jobTitle}`, yearsMin: 5, yearsMax: 8, skills: ['Advanced techniques', 'Mentoring', 'Technical writing'] },
        { title: `Senior ${jobTitle}`, yearsMin: 8, yearsMax: 12, skills: ['Team leadership', 'Strategic thinking'] },
        { title: `Lead / Principal ${jobTitle}`, yearsMin: 12, yearsMax: 99, skills: ['Vision setting', 'Innovation', 'Executive stakeholder management'] },
      ],
      salaryRanges: [
        { level: 'Entry', min: 45000 * ETB, max: 70000 * ETB },
        { level: 'Mid', min: 70000 * ETB, max: 110000 * ETB },
        { level: 'Senior', min: 110000 * ETB, max: 150000 * ETB },
        { level: 'Lead', min: 150000 * ETB, max: 190000 * ETB },
        { level: 'Principal', min: 190000 * ETB, max: 240000 * ETB },
      ],
    };
  }
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userSkillRows = await getUserSkills(user.id);
    const userSkills = userSkillRows.map((s) => ({
      name: s.name,
      proficiency: s.proficiency ?? 'intermediate',
      yearsOfExperience: s.yearsOfExperience ?? 0,
    }));

    const totalYears = userSkillRows.reduce(
      (sum, s) => sum + (s.yearsOfExperience ?? 0),
      0
    );

    const skillNames = userSkills.map((s) => s.name.toLowerCase());

    // Detect career path using fuzzy/keyword matching
    const detectedPathName = detectCareerPath(skillNames);

    // Look up known path or generate generic one
    let careerPath = careerPaths[detectedPathName];
    if (!careerPath) {
      careerPath = await generateGenericRoadmap(detectedPathName);
    }

    // Determine current level
    let currentLevel: (typeof careerPath.levels[0] & { index: number }) | null = null;
    let nextLevel: typeof careerPath.levels[0] | null = null;

    for (let i = 0; i < careerPath.levels.length; i++) {
      const level = careerPath.levels[i];
      if (totalYears >= level.yearsMin && totalYears < level.yearsMax) {
        currentLevel = { ...level, index: i };
        nextLevel = careerPath.levels[i + 1] || null;
        break;
      }
    }

    // Fallback to first level if nothing matched
    if (!currentLevel) {
      currentLevel = { ...careerPath.levels[0], index: 0 };
      nextLevel = careerPath.levels[1] || null;
    }

    const yearsToNext = nextLevel ? Math.max(0, nextLevel.yearsMin - totalYears) : 0;

    const missingSkills: string[] = nextLevel
      ? nextLevel.skills.filter(
          skill => !skillNames.some(s => s.includes(skill.toLowerCase()))
        )
      : [];

    const recommendations = missingSkills.map(skill => ({
      skill,
      courses: [
        { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(skill)}` },
        { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(skill)}` },
      ],
      estimatedTime: `${Math.floor(Math.random() * 4) + 2} weeks`,
    }));

    const salaryRange = careerPath.salaryRanges[currentLevel.index] || careerPath.salaryRanges[0];

    return NextResponse.json({
      success: true,
      currency: 'ETB',
      careerPath: {
        name: detectedPathName,
        currentLevel: {
          title: currentLevel.title,
          yearsRequired: currentLevel.yearsMin,
          skills: currentLevel.skills,
        },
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
          next: nextLevel ? careerPath.salaryRanges[currentLevel.index + 1] ?? null : null,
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
