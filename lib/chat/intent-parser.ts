/**
 * Intent parser for the AI Copilot chat.
 * Extracts structured intent + entities from a natural language message.
 * No regex dragons — clean, composable, testable.
 */

export type IntentType =
  | 'search_jobs'
  | 'analyze_profile'
  | 'explain_match'
  | 'skill_gap'
  | 'get_recommendations'
  | 'career_path'
  | 'apply_job'
  | 'platform_info'
  | 'unknown';

export interface ParsedIntent {
  type: IntentType;
  /** Raw query to pass to search */
  query?: string;
  /** Extracted entities */
  entities: {
    role?: string;
    location?: string;
    salary?: number;
    jobType?: 'full-time' | 'part-time' | 'contract' | 'remote';
    experienceLevel?: string;
    skills?: string[];
    jobId?: string;
  };
  /** Confidence 0–1 */
  confidence: number;
}

// ── Entity extractors ──────────────────────────────────────────────────────

function extractLocation(text: string): string | undefined {
  // Common Ethiopian cities + generic patterns
  const cities = [
    'addis ababa', 'addis', 'dire dawa', 'hawassa', 'mekelle', 'gondar',
    'bahir dar', 'jimma', 'adama', 'nairobi', 'kampala', 'remote',
  ];
  const q = text.toLowerCase();
  for (const city of cities) {
    if (q.includes(city)) {
      return city === 'addis' ? 'Addis Ababa' : toTitleCase(city);
    }
  }
  // "in <City>" pattern
  const inMatch = q.match(/\bin\s+([a-z\s]{3,20}?)(?:\s+(?:with|and|salary|above|under|for|jobs?|\d)|$)/);
  if (inMatch) return toTitleCase(inMatch[1].trim());
  return undefined;
}

function extractSalary(text: string): number | undefined {
  // "above 20000", "over 30k", "minimum 15,000", "≥ 25000"
  const match = text.match(/(?:above|over|minimum|min|≥|>)\s*(\d[\d,\.]*)\s*k?/i);
  if (!match) return undefined;
  const raw = parseFloat(match[1].replace(/,/g, ''));
  return match[0].toLowerCase().includes('k') ? raw * 1000 : raw;
}

function extractJobType(text: string): ParsedIntent['entities']['jobType'] | undefined {
  const q = text.toLowerCase();
  if (/\bremote\b/.test(q)) return 'remote';
  if (/\bpart[\s-]?time\b/.test(q)) return 'part-time';
  if (/\bcontract\b/.test(q)) return 'contract';
  if (/\bfull[\s-]?time\b/.test(q)) return 'full-time';
  return undefined;
}

function extractExperienceLevel(text: string): string | undefined {
  const q = text.toLowerCase();
  if (/\bjunior\b|\bentry[\s-]?level\b/.test(q)) return 'junior';
  if (/\bsenior\b/.test(q)) return 'senior';
  if (/\blead\b|\bstaff\b/.test(q)) return 'lead';
  if (/\bmid[\s-]?level\b|\bmid\b/.test(q)) return 'mid';
  return undefined;
}

function extractRole(text: string): string | undefined {
  // Strip filler words, keep the job-title noun phrase
  const stripped = text
    .replace(/find me|find|show me|search for|look for|i want|i need|get me|give me/gi, '')
    .replace(/jobs?|positions?|roles?|openings?|listings?/gi, '')
    .replace(/\bin\s+\w[\w\s]*/gi, '')
    .replace(/\bwith\b.*/gi, '')
    .replace(/\babove\b.*/gi, '')
    .replace(/\bover\b.*/gi, '')
    .trim();

  // Remove leading/trailing common words
  const cleaned = stripped
    .replace(/^(a|an|some|any|the)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length > 1 ? cleaned : undefined;
}

function toTitleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Intent classifiers ─────────────────────────────────────────────────────

const SEARCH_PATTERNS = [
  /find\s+(me\s+)?jobs?/i,
  /show\s+(me\s+)?jobs?/i,
  /search\s+(for\s+)?jobs?/i,
  /look\s+for\s+jobs?/i,
  /jobs?\s+(in|for|with|at)/i,
  /\b(react|python|node|java|sql|data\s*analyst|developer|engineer|designer|manager|analyst)\s+(jobs?|positions?|roles?)/i,
  /any\s+jobs?/i,
  /available\s+jobs?/i,
  /job\s+listings?/i,
  /open\s+roles?/i,
  /hiring\s+for/i,
];

const PROFILE_PATTERNS = [
  /analyze\s+(my\s+)?profile/i,
  /how\s+is\s+my\s+profile/i,
  /what\s+(does\s+)?my\s+profile/i,
  /profile\s+(score|analysis|review|strength)/i,
  /how\s+complete\s+is\s+my/i,
  /review\s+my\s+profile/i,
  /profile\s+completeness/i,
];

const SKILL_GAP_PATTERNS = [
  /skill\s*gap/i,
  /missing\s+skills?/i,
  /what\s+skills?\s+(am\s+i\s+missing|do\s+i\s+need|should\s+i\s+learn)/i,
  /skills?\s+i\s+(don'?t\s+have|lack|am\s+missing)/i,
  /what\s+do\s+i\s+need\s+to\s+learn/i,
  /upskill/i,
  /gap\s+analysis/i,
];

const RECOMMENDATION_PATTERNS = [
  /recommend\s+(me\s+)?(some\s+)?jobs?/i,
  /what\s+jobs?\s+(are\s+)?(good|best|right|fit|suitable)\s+for\s+me/i,
  /jobs?\s+for\s+me/i,
  /best\s+jobs?\s+for\s+me/i,
  /personalized\s+jobs?/i,
  /jobs?\s+based\s+on\s+my\s+profile/i,
  /my\s+recommendations?/i,
  /suggest\s+(me\s+)?jobs?/i,
];

const CAREER_PATTERNS = [
  /career\s+(path|road\s*map|progression|plan|advice|growth)/i,
  /career\s+intelligence/i,
  /how\s+do\s+i\s+(become|get\s+to|advance\s+to|grow\s+to)/i,
  /next\s+(step|level|role|job)\s+in\s+my\s+career/i,
  /grow\s+(my\s+)?career/i,
  /career\s+roadmap/i,
  /become\s+a\s+(senior|lead|principal|manager|cto|director)/i,
];

const MATCH_EXPLAIN_PATTERNS = [
  /why\s+(am\s+i\s+a|is\s+(my\s+)?match|did\s+i\s+get)/i,
  /explain\s+my\s+match/i,
  /what\s+is\s+my\s+match\s+score/i,
  /match\s+score\s+(for|on)/i,
  /why\s+(\d+)%/i,
  /how\s+(was|is)\s+(my\s+)?score\s+calculated/i,
];

// ── Main parser ────────────────────────────────────────────────────────────

export function parseIntent(message: string): ParsedIntent {
  const q = message.trim();
  const entities: ParsedIntent['entities'] = {};

  // Extract entities regardless of intent
  const location = extractLocation(q);
  if (location) entities.location = location;

  const salary = extractSalary(q);
  if (salary) entities.salary = salary;

  const jobType = extractJobType(q);
  if (jobType) entities.jobType = jobType;

  const expLevel = extractExperienceLevel(q);
  if (expLevel) entities.experienceLevel = expLevel;

  // Match intent
  if (SEARCH_PATTERNS.some((p) => p.test(q))) {
    const role = extractRole(q);
    if (role) entities.role = role;
    return {
      type: 'search_jobs',
      query: [role, location, expLevel, jobType].filter(Boolean).join(' ').trim() || q,
      entities,
      confidence: 0.9,
    };
  }

  if (SKILL_GAP_PATTERNS.some((p) => p.test(q))) {
    return { type: 'skill_gap', entities, confidence: 0.9 };
  }

  if (PROFILE_PATTERNS.some((p) => p.test(q))) {
    return { type: 'analyze_profile', entities, confidence: 0.9 };
  }

  if (RECOMMENDATION_PATTERNS.some((p) => p.test(q))) {
    return { type: 'get_recommendations', entities, confidence: 0.9 };
  }

  if (CAREER_PATTERNS.some((p) => p.test(q))) {
    return { type: 'career_path', entities, confidence: 0.9 };
  }

  if (MATCH_EXPLAIN_PATTERNS.some((p) => p.test(q))) {
    return { type: 'explain_match', entities, confidence: 0.9 };
  }

  // Ambiguous — if message is short and looks job-related, treat as search
  if (q.split(' ').length <= 6 && /\b(developer|engineer|analyst|designer|manager|scientist|intern)\b/i.test(q)) {
    const role = extractRole(q);
    if (role) entities.role = role;
    return {
      type: 'search_jobs',
      query: q,
      entities,
      confidence: 0.7,
    };
  }

  return { type: 'unknown', entities, confidence: 0 };
}
