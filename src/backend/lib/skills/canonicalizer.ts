const canonicalSkillMap: Record<string, string> = {
  'js': 'JavaScript',
  'javascript': 'JavaScript',
  'typescript': 'TypeScript',
  'ts': 'TypeScript',
  'node': 'Node.js',
  'nodejs': 'Node.js',
  'node.js': 'Node.js',
  'react': 'React',
  'reactjs': 'React',
  'react.js': 'React',
  'vue': 'Vue',
  'vuejs': 'Vue',
  'angular': 'Angular',
  'next': 'Next.js',
  'nextjs': 'Next.js',
  'next.js': 'Next.js',
  'nestjs': 'NestJS',
  'express': 'Express',
  'python': 'Python',
  'py': 'Python',
  'java': 'Java',
  'c#': 'C#',
  'csharp': 'C#',
  'c++': 'C++',
  'go': 'Go',
  'golang': 'Go',
  'dotnet': '.NET',
  '.net': '.NET',
  'aws': 'AWS',
  'azure': 'Azure',
  'gcp': 'GCP',
  'google cloud': 'GCP',
  'postgresql': 'PostgreSQL',
  'mysql': 'MySQL',
  'mongodb': 'MongoDB',
  'redis': 'Redis',
  'docker': 'Docker',
  'kubernetes': 'Kubernetes',
  'ci/cd': 'CI/CD',
  'html': 'HTML',
  'css': 'CSS',
  'html/css': 'HTML/CSS',
  'sass': 'Sass',
  'scss': 'Sass',
  'graphql': 'GraphQL',
  'machine learning': 'Machine Learning',
  'artificial intelligence': 'AI',
  'ai': 'AI',
  'data science': 'Data Science',
  'data engineering': 'Data Engineering',
  'sql': 'SQL',
  'elasticsearch': 'Elasticsearch',
  'fullstack': 'Full Stack',
  'full-stack': 'Full Stack',
  'frontend': 'Frontend',
  'backend': 'Backend',
  'devops': 'DevOps',
  'ux': 'UX',
  'ui': 'UI',
};

function normalizeSkillKey(skill: string): string {
  return skill
    .trim()
    .toLowerCase()
    .replace(/\+/g, '+')
    .replace(/[#]/g, '#')
    .replace(/\./g, '.')
    .replace(/[^a-z0-9#+\.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSkillName(skill: string): string {
  const trimmed = skill.trim().replace(/\s+/g, ' ');
  if (!trimmed) return trimmed;
  return trimmed
    .split(' ')
    .map((word) => {
      if (word.toUpperCase() === word) return word;
      return word[0].toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function canonicalizeSkillName(skill: string): string {
  if (!skill || typeof skill !== 'string') return '';
  const key = normalizeSkillKey(skill);
  const canonical = canonicalSkillMap[key];
  if (canonical) return canonical;
  return cleanSkillName(skill);
}

export function canonicalizeSkills(skills: string[]): string[] {
  return skills
    .map((skill) => canonicalizeSkillName(skill))
    .filter((skill, index, all) => skill && all.indexOf(skill) === index);
}
