export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * POST /api/chat
 * Body: { message: string, history?: { role: 'user'|'assistant', content: string }[] }
 *
 * Uses OpenAI if OPENAI_API_KEY is set, otherwise falls back to a smart
 * rule-based engine that uses real platform data (jobs, skills, stats).
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const { message, history = [] } = await request.json();

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Try OpenAI first if configured
    if (process.env.OPENAI_API_KEY) {
      try {
        const reply = await callOpenAI(message, history, user);
        return NextResponse.json({ reply, source: 'openai' });
      } catch (err) {
        console.warn('OpenAI failed, falling back to smart engine:', err);
      }
    }

    // Smart rule-based engine using real platform data
    const reply = await smartReply(message, user);
    return NextResponse.json({ reply, source: 'smart' });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}

async function callOpenAI(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null
): Promise<string> {
  const systemPrompt = `You are an AI career assistant for an AI-powered job matching platform called "AI Job Match".
You help job seekers find jobs, understand their skill gaps, and advance their careers.
You also help employers post jobs and find the best candidates.
${user ? `The current user is ${user.name}, a ${user.role}.` : 'The user is not logged in.'}
Be concise, helpful, and professional. Keep responses under 3 sentences unless asked for detail.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.slice(-6), // last 6 messages for context
        { role: 'user', content: message },
      ],
      max_tokens: 200,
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

  // Greetings
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy)/i.test(q)) {
    if (user) {
      return `Hi ${user.name}! 👋 I'm your AI career assistant. I can help you find jobs, analyze your skill gaps, or answer questions about the platform. What would you like to do?`;
    }
    return `Hi there! 👋 I'm your AI career assistant. I can help you find jobs, understand how our AI matching works, or get you started. What would you like to know?`;
  }

  // Job search queries
  if (/find|search|look.*job|job.*search|available.*job|job.*available/i.test(q)) {
    try {
      const jobs = await sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`;
      const count = jobs[0]?.count ?? 0;
      return `We currently have ${count} active job listings on the platform. You can browse them at /jobs, or I can help you find jobs matching specific skills. What type of role are you looking for?`;
    } catch {
      return `You can browse all active jobs at /jobs. Use the filters to narrow by job type, experience level, or salary range. Our AI will also rank results by how well they match your profile.`;
    }
  }

  // Skills / skill gap
  if (/skill|gap|learn|missing|improve|upskill/i.test(q)) {
    return `Our AI analyzes your profile skills against job requirements to show you exactly what's missing. Go to any job listing and click "Skill Gap Analysis" to see your match score and which skills to learn next. Want me to explain how the scoring works?`;
  }

  // Match score / AI matching
  if (/match|score|ai|algorithm|how.*work|recommend/i.test(q)) {
    return `Our AI uses a hybrid scoring formula: 65% semantic similarity (embedding vectors), 25% keyword matching, and 10% behavioral signals like your saved jobs and applications. The higher your match score, the better the fit. Complete your profile to improve your scores.`;
  }

  // Apply / application
  if (/apply|application|applied|submit|cover.*letter/i.test(q)) {
    if (user?.role?.includes('seeker') || user?.role?.includes('candidate')) {
      try {
        const apps = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobSeekerId" = ${user.id}`;
        const count = apps[0]?.count ?? 0;
        return `You have ${count} application${count !== 1 ? 's' : ''} so far. You can track them all at /applications. To apply to a new job, find it at /jobs and click "Apply". You can add a cover letter before submitting.`;
      } catch {
        return `You can track all your applications at /applications. To apply, browse jobs at /jobs and click the Apply button on any listing.`;
      }
    }
    return `To apply for jobs, create a job seeker account and complete your profile. Then browse /jobs and click Apply on any listing. You can add a cover letter and track your application status in real time.`;
  }

  // Profile
  if (/profile|resume|cv|experience|education/i.test(q)) {
    return `A complete profile improves your AI match scores significantly. Go to /profile to add your skills, work experience, education, and resume URL. The platform calculates a completeness score and shows you what to add next.`;
  }

  // Employer / post job
  if (/employer|post.*job|hire|hiring|candidate|recruit/i.test(q)) {
    try {
      const employers = await sql`SELECT COUNT(*)::int as count FROM employer_profiles`;
      const count = employers[0]?.count ?? 0;
      return `We have ${count} employers on the platform. Employers can post jobs at /jobs/create and our AI automatically ranks candidates by match score. The employer dashboard at /employer/jobs shows applicant pipelines and hiring analytics.`;
    } catch {
      return `Employers can post jobs at /jobs/create. Our AI ranks all applicants by match score so you see the best candidates first. Visit /employer/jobs to manage your listings and review applications.`;
    }
  }

  // Salary
  if (/salary|pay|compensation|earn|wage/i.test(q)) {
    try {
      const salaries = await sql`
        SELECT AVG("salaryMin")::int as avg_min, AVG("salaryMax")::int as avg_max
        FROM jobs WHERE "isActive" = true AND "salaryMin" IS NOT NULL
      `;
      const avgMin = salaries[0]?.avg_min;
      const avgMax = salaries[0]?.avg_max;
      if (avgMin && avgMax) {
        return `Based on current active listings, average salaries range from ${avgMin.toLocaleString()} to ${avgMax.toLocaleString()} ETB. Salary varies by role and experience level. You can filter jobs by salary range on the /jobs page.`;
      }
    } catch { /* fallback */ }
    return `Salary information is shown on each job listing. You can filter jobs by minimum salary on the /jobs page. Set your salary preferences in your profile to get better-matched recommendations.`;
  }

  // Notifications
  if (/notif|alert|email|update/i.test(q)) {
    return `You'll receive notifications when your application status changes, when new jobs match your profile, and for platform updates. Check /notifications to see all your alerts and mark them as read.`;
  }

  // Saved jobs
  if (/save|bookmark|favorite|wishlist/i.test(q)) {
    return `You can save jobs to review later by clicking the bookmark icon on any job card. View all your saved jobs at /saved-jobs. Saved jobs also improve your AI recommendations over time.`;
  }

  // How to get started
  if (/start|begin|new|register|sign.*up|create.*account/i.test(q)) {
    return `Getting started is easy: 1) Create a free account at /login, 2) Complete your profile with skills and experience, 3) Browse AI-matched jobs at /jobs. The more complete your profile, the better your match scores.`;
  }

  // Platform stats
  if (/stat|number|how many|platform|user/i.test(q)) {
    try {
      const [users, jobs] = await Promise.all([
        sql`SELECT COUNT(*)::int as count FROM users`,
        sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`,
      ]);
      return `The platform currently has ${users[0]?.count ?? 0} registered users and ${jobs[0]?.count ?? 0} active job listings. Our AI has processed thousands of skill-job matches to help connect the right people with the right opportunities.`;
    } catch {
      return `Our platform connects job seekers with employers using AI-powered matching. Sign up to see personalized job recommendations based on your unique skill profile.`;
    }
  }

  // Fallback — still useful
  const fallbacks = [
    `I can help you with job searching, understanding your AI match scores, skill gap analysis, or navigating the platform. What would you like to know more about?`,
    `That's a great question! For the most accurate answer, try browsing /jobs for listings or /profile to update your skills. Is there something specific I can help you with?`,
    `I'm here to help with your job search journey. I can explain how our AI matching works, help you find jobs, or guide you through the platform features. What's on your mind?`,
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
