export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * POST /api/chat
 * Body: { message: string, history?: { role: 'user'|'assistant', content: string }[] }
 *
 * Priority order:
 * 1. Google Gemini (free tier) — set GEMINI_API_KEY
 * 2. OpenAI — set OPENAI_API_KEY
 * 3. Smart rule-based engine using real platform data
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const { message, history = [] } = await request.json();

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // 1. Try Google Gemini
    if (process.env.GEMINI_API_KEY) {
      try {
        const reply = await callGemini(message, history, user);
        return NextResponse.json({ reply, source: 'gemini' });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        if (errMsg === 'RATE_LIMITED') {
          console.warn('Gemini rate limited, using smart engine');
        } else {
          // Log the error server-side only — never show ugly errors to users
          console.error('Gemini unavailable:', errMsg);
        }
        // Always fall through to smart engine silently
      }
    }

    // 2. Try OpenAI
    if (process.env.OPENAI_API_KEY) {
      try {
        const reply = await callOpenAI(message, history, user);
        return NextResponse.json({ reply, source: 'openai' });
      } catch (err) {
        console.warn('OpenAI failed, falling back to smart engine:', err);
      }
    }

    // 3. Smart rule-based engine
    const reply = await smartReply(message, user);
    return NextResponse.json({ reply, source: 'smart' });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}

function buildSystemPrompt(user: { name: string; role: string } | null): string {
  return `You are an AI career assistant for "AI Job Match" — an AI-powered job matching platform built for Ethiopia and East Africa.

Your capabilities:
- Help job seekers find jobs, understand AI match scores, and analyze skill gaps
- Help employers post jobs and find the best candidates
- Explain how the platform's AI matching works (semantic embeddings + keyword + behavioral signals)
- Answer questions in ANY language the user writes in — including Amharic (አማርኛ), English, or any other language
- Be conversational, helpful, and concise (2-3 sentences unless more detail is needed)

Platform features:
- AI-powered job matching with match scores (0-100%)
- Skill gap analysis showing missing skills and learning resources
- Saved jobs, application tracking, notifications
- Career path intelligence and recommendations
- Employer dashboard with applicant pipeline

${user ? `Current user: ${user.name} (${user.role})` : 'User is not logged in.'}

IMPORTANT: Always respond in the SAME language the user writes in. If they write in Amharic, respond in Amharic. If English, respond in English.`;
}

async function callGemini(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null
): Promise<string> {
  const systemPrompt = buildSystemPrompt(user);
  const apiKey = process.env.GEMINI_API_KEY!;

  const contents = [
    { role: 'user', parts: [{ text: systemPrompt }] },
    { role: 'model', parts: [{ text: 'Understood. I am ready to help as the AI career assistant for AI Job Match.' }] },
    ...history.slice(-8).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const body = JSON.stringify({
    contents,
    generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
    ],
  });

  // Detect key type: AIza = simple API key, AQ. = OAuth/service account token
  const isOAuthKey = apiKey.startsWith('AQ.');

  // Try models in order
  const models = [
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
    'gemini-1.5-flash-latest',
    'gemini-pro',
  ];

  let lastError = '';
  for (const model of models) {
    let url: string;
    let headers: Record<string, string>;

    if (isOAuthKey) {
      // OAuth token — use Authorization Bearer header, no key in URL
      url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      };
    } else {
      // Simple API key — use key query param
      url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      headers = { 'Content-Type': 'application/json' };
    }

    const response = await fetch(url, { method: 'POST', headers, body });

    if (response.status === 404) {
      lastError = `${model} not found`;
      continue;
    }

    if (response.status === 429) {
      throw new Error('RATE_LIMITED');
    }

    if (response.status === 401 || response.status === 403) {
      const err = await response.text();
      throw new Error(`Gemini auth error ${response.status}: ${err}`);
    }

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    return text;
  }

  throw new Error(`No available Gemini model found. Last error: ${lastError}`);
}

async function callOpenAI(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null
): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: buildSystemPrompt(user) },
        ...history.slice(-6),
        { role: 'user', content: message },
      ],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  if (!response.ok) throw new Error(`OpenAI error: ${response.status}`);
  const data = await response.json();
  return data.choices[0].message.content;
}

async function smartReply(
  message: string,
  user: { id: string; name: string; role: string } | null
): Promise<string> {
  const q = message.toLowerCase();

  // Language detection — Amharic unicode range
  const isAmharic = /[\u1200-\u137F]/.test(message);
  if (isAmharic) {
    return 'ሰላም! 👋 የAI Job Match ረዳት ነኝ። ስለ ስራ ፍለጋ፣ AI ማዛመጃ ውጤት፣ ወይም ፕላትፎርሙን እንዴት መጠቀም እንደሚቻል ልረዳዎ እችላለሁ። ምን ማወቅ ይፈልጋሉ?';
  }

  // Greetings
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy|sup|what'?s up)/i.test(q)) {
    if (user) {
      return `Hi ${user.name}! 👋 I'm your AI career assistant. I can help you find jobs, analyze your skill gaps, or explain how our AI matching works. What would you like to do?`;
    }
    return `Hi there! 👋 I'm your AI career assistant. I can help you find jobs, understand how our AI matching works, or get you started on the platform. What would you like to know?`;
  }

  // Language / capability questions
  if (/amharic|አማርኛ|language|speak|talk in|can you.*speak|do you.*speak/i.test(q)) {
    return `I can understand questions in Amharic (አማርኛ) and other languages! Try typing in Amharic and I'll respond in Amharic. I'm here to help with job searching, skill gap analysis, and everything about the AI Job Match platform.`;
  }

  // What can you do / capabilities
  if (/what can you|what do you|help me|capabilities|features|what.*do/i.test(q)) {
    return `I can help you with: 🔍 Finding jobs at /jobs, 📊 Understanding your AI match scores, 🎯 Skill gap analysis, 📝 Application tracking at /applications, 👤 Profile tips at /profile, 🏢 Employer tools at /employer/jobs, and general career advice. What would you like to explore?`;
  }

  // Developer / about / team
  if (/who\s+(built|made|created|developed|wrote|designed)|developer|team|author|about.*platform|platform.*about|who.*you|what.*platform/i.test(q)) {
    return `AI Job Match was built by AYinadis and Abebech as an enterprise internship project. AYinadis built the AI search engine, candidate intelligence, semantic matching, and platform infrastructure. Abebech built the employer intelligence, analytics, and AI insights systems. It's designed as a production-quality AI recruitment platform for Ethiopia and East Africa.`;
  }

  // Thank you
  if (/thank|thanks|great|awesome|perfect|excellent|good job|well done/i.test(q)) {
    return `You're welcome! 😊 Feel free to ask anything else about jobs, your profile, or how our AI matching works. Good luck with your job search!`;
  }

  // Job search
  if (/find|search|look.*job|job.*search|available.*job|job.*available|browse.*job/i.test(q)) {
    try {
      const jobs = await sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`;
      const count = jobs[0]?.count ?? 0;
      return `We currently have ${count} active job listings. Browse them at /jobs — our AI ranks results by how well they match your profile. You can filter by job type, experience level, location, and salary range.`;
    } catch {
      return `Browse all active jobs at /jobs. Use the filters to narrow by job type, experience level, or salary. Our AI ranks results by match score based on your profile.`;
    }
  }

  // Skills / skill gap
  if (/skill|gap|learn|missing|improve|upskill|course/i.test(q)) {
    return `Our AI compares your profile skills against job requirements to show exactly what's missing. Open any job listing and click "Skill Gap Analysis" to see your match score and get learning resource links for each missing skill.`;
  }

  // AI matching explanation
  if (/\bmatch\s*score\b|\bhow.*ai.*work\b|\bai.*match\b|\bembedding\b|\bvector\b|\balgorithm\b|\brecommend.*work\b/i.test(q)) {
    return `Our AI uses a hybrid scoring formula: 65% semantic similarity (embedding vectors from your profile vs job description), 25% keyword matching, and 10% behavioral signals like saved jobs and applications. Scores range 0–100%. Complete your profile to improve your scores.`;
  }

  // Apply / applications
  if (/apply|application|applied|submit|cover.*letter|withdraw/i.test(q)) {
    if (user?.role?.toLowerCase().includes('seeker') || user?.role?.toLowerCase().includes('candidate')) {
      try {
        const apps = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobSeekerId" = ${user.id}`;
        const count = apps[0]?.count ?? 0;
        return `You have ${count} application${count !== 1 ? 's' : ''} so far. Track them all at /applications. To apply to a new job, find it at /jobs and click "Apply" — you can add a cover letter before submitting.`;
      } catch {
        return `Track all your applications at /applications. To apply, browse /jobs and click Apply on any listing. You can add a cover letter and track your status in real time.`;
      }
    }
    return `To apply for jobs, create a job seeker account and complete your profile. Then browse /jobs and click Apply on any listing. You can add a cover letter and track your application status.`;
  }

  // Profile
  if (/profile|resume|cv|experience|education|complete/i.test(q)) {
    return `A complete profile significantly improves your AI match scores. Go to /profile to add skills, work experience, education, and your resume URL. The platform shows a completeness percentage and tells you exactly what to add next.`;
  }

  // Employer / hiring
  if (/employer|post.*job|hire|hiring|candidate|recruit|talent/i.test(q)) {
    try {
      const jobs = await sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`;
      return `Employers can post jobs at /jobs/create. Our AI automatically ranks all applicants by match score so you see the best candidates first. The employer dashboard at /employer/jobs shows your full applicant pipeline and hiring analytics. There are currently ${jobs[0]?.count ?? 0} active listings.`;
    } catch {
      return `Employers can post jobs at /jobs/create. Our AI ranks all applicants by match score. Visit /employer/jobs to manage listings and review applications with AI-powered candidate insights.`;
    }
  }

  // Salary
  if (/salary|pay|compensation|earn|wage|money/i.test(q)) {
    try {
      const s = await sql`SELECT AVG("salaryMin")::int as avg_min, AVG("salaryMax")::int as avg_max FROM jobs WHERE "isActive" = true AND "salaryMin" IS NOT NULL`;
      if (s[0]?.avg_min) {
        return `Based on current active listings, average salaries range from ${s[0].avg_min.toLocaleString()} to ${(s[0].avg_max ?? 0).toLocaleString()} ETB. Filter jobs by salary range on the /jobs page, and set your salary preferences in your profile for better recommendations.`;
      }
    } catch { /* fallback */ }
    return `Salary details are shown on each job listing. Filter by minimum salary on the /jobs page. Set your salary preferences in your profile to get better-matched recommendations.`;
  }

  // Getting started
  if (/start|begin|new|register|sign.*up|create.*account|how.*use/i.test(q)) {
    return `Getting started is easy: 1) Create a free account at /login, 2) Complete your profile with skills and experience at /profile, 3) Browse AI-matched jobs at /jobs. The more complete your profile, the better your match scores.`;
  }

  // Platform stats — tightened regex, must be explicitly about numbers/counts
  if (/\bhow many\b|\bstat(istic)?s?\b|\btotal\b.*\b(user|job|listing)\b|\b(user|job|listing).*\btotal\b/i.test(q)) {
    try {
      const [users, jobs] = await Promise.all([
        sql`SELECT COUNT(*)::int as count FROM users`,
        sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`,
      ]);
      return `The platform has ${users[0]?.count ?? 0} registered users and ${jobs[0]?.count ?? 0} active job listings. Our AI processes semantic embeddings to match candidates with the right opportunities.`;
    } catch {
      return `Our platform connects job seekers with employers using AI-powered matching. Sign up to see personalized job recommendations based on your unique skill profile.`;
    }
  }

  // Developer / about / team
  if (/who\s+(built|made|created|developed|built|wrote|designed)|developer|team|author|about.*platform|platform.*about/i.test(q)) {
    return `This platform was built by AYinadis and Abebech as an enterprise internship project. AYinadis owns the AI search, candidate intelligence, and platform infrastructure. Abebech owns the employer intelligence, analytics, and AI insights systems. It's designed as a production-quality AI recruitment ecosystem.`;
  }

  // Notifications / saved jobs
  if (/notif|alert|saved|bookmark|favorite/i.test(q)) {
    return `You can save jobs at /saved-jobs and receive notifications when your application status changes or new matching jobs are posted. Check /notifications for all your alerts.`;
  }

  // Generic fallback — helpful and specific
  const topic = q.length > 50 ? q.substring(0, 50) + '...' : q;
  return `That's a great question! For the most accurate answer about "${topic}", I'd recommend: browsing /jobs for listings, checking /profile for career tips, or visiting /dashboard for your personalized AI recommendations. Is there something specific about job searching, skill gaps, or the platform I can help with?`;
}
