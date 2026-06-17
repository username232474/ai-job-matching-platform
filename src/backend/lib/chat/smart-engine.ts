/**
 * Comprehensive smart chat engine for AI Job Match platform.
 * Covers every aspect of the platform so it can answer any system-related question
 * without requiring an external AI API key.
 */

import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export interface ChatUser {
  id: string;
  name: string;
  role: string;
  email?: string;
}

export async function smartReply(message: string, user: ChatUser | null): Promise<string> {
  const q = message.toLowerCase().trim();

  // ── Amharic ──────────────────────────────────────────────────────────────
  if (/[\u1200-\u137F]/.test(message)) {
    return handleAmharic(message, user);
  }

  // ── ACTION: Find me jobs ──────────────────────────────────────────────────
  if (/^(find|show|get|list|give)\s+me\s+jobs?|jobs?\s+matching\s+(my|me)|what jobs? (are|match)|show jobs?/i.test(q)) {
    try {
      const jobs = await sql`
        SELECT id, title, company_name, location, job_type, salary_min, salary_max
        FROM jobs WHERE is_active = true
        ORDER BY created_at DESC LIMIT 5
      `;
      if (jobs.length === 0) {
        return `No active jobs found right now. Check back soon or visit [/jobs](/jobs) to browse all listings.`;
      }
      const jobList = jobs
        .map(
          (j, i) =>
            `**${i + 1}. ${j.title}** at ${j.companyName}\n   📍 ${j.location || 'Ethiopia'} · ${j.jobType || 'Full-time'}${j.salaryMin ? ` · ${Number(j.salaryMin).toLocaleString()} ETB` : ''}\n   👉 [View job](/jobs/${j.id})`
        )
        .join('\n\n');
      return `Here are **5 active jobs** on the platform:\n\n${jobList}\n\n🔍 [Browse all jobs with filters →](/jobs)`;
    } catch {
      return `Browse all active jobs at [/jobs](/jobs). Jobs are sorted by your AI match score when you're logged in.`;
    }
  }

  // ── ACTION: Analyze my profile / skill gaps ───────────────────────────────
  if (/analyze (my )?profile|what('s| is| are) my (gaps?|missing|weaknesses?)|skill\s*gaps?.*mine|my gaps?/i.test(q)) {
    if (!user) {
      return `Please [log in](/login) first so I can analyze your profile and skill gaps.`;
    }
    try {
      // Get user's skills
      const userSkills = await sql`
        SELECT s.name FROM user_skills us
        JOIN skills s ON s.id = us.skill_id
        JOIN job_seeker_profiles jsp ON jsp.id = jss.seeker_id
        WHERE jsp.user_id = ${user.id}
      `;
      const skillNames = userSkills.map((s) => s.name as string);

      // Get top 3 missing skills from active jobs
      let missingSkills: Array<{ name: string; demand: number }> = [];
      if (skillNames.length > 0) {
        missingSkills = await sql`
          SELECT s.name, COUNT(*)::int as demand
          FROM job_skills js
          JOIN skills s ON s.id = js.skill_id
          JOIN jobs j ON j.id = js.job_id
          WHERE j.is_active = true
          AND s.name NOT IN (SELECT s2.name FROM user_skills us2
            JOIN skills s2 ON s2.id = us2.skill_id
            JOIN job_seeker_profiles jsp2 ON jsp2.id = jss2.seeker_id
            WHERE jsp2.user_id = ${user.id})
          GROUP BY s.name ORDER BY demand DESC LIMIT 3
        ` as Array<{ name: string; demand: number }>;
      } else {
        missingSkills = await sql`
          SELECT s.name, COUNT(*)::int as demand
          FROM job_skills js
          JOIN skills s ON s.id = js.skill_id
          JOIN jobs j ON j.id = js.job_id
          WHERE j.is_active = true
          GROUP BY s.name ORDER BY demand DESC LIMIT 3
        ` as Array<{ name: string; demand: number }>;
      }

      const currentSkillsText = skillNames.length > 0
        ? `✅ **Your current skills (${skillNames.length}):** ${skillNames.slice(0, 6).join(', ')}${skillNames.length > 6 ? ` +${skillNames.length - 6} more` : ''}`
        : `⚠️ No skills found in your profile yet.`;

      const missingText = missingSkills.length > 0
        ? missingSkills.map((s) => `• **${s.name}** — needed by ${s.demand} active job(s)`).join('\n')
        : 'No major gaps detected — great coverage!';

      return `**Profile Skill Gap Analysis for ${user.name}:**\n\n${currentSkillsText}\n\n❌ **Top 3 missing in-demand skills:**\n${missingText}\n\n📋 [View full resume report →](/profile/resume-report)\n🗺️ [See career roadmap →](/career-roadmap)`;
    } catch {
      return `I couldn't load your profile data right now. Visit [/profile](/profile) to review your skills, or [/profile/resume-report](/profile/resume-report) for your full AI report.`;
    }
  }

  // ── ACTION: Help me apply / apply to best job ─────────────────────────────
  if (/apply (to|for)? (the )?best|help me apply|apply now|which job should i apply/i.test(q)) {
    if (!user) {
      return `Please [log in](/login) first so I can find the best job match for you.`;
    }
    try {
      const jobs = await sql`
        SELECT id, title, company_name, location, job_type
        FROM jobs WHERE is_active = true
        ORDER BY created_at DESC LIMIT 1
      `;
      if (jobs.length === 0) {
        return `No active jobs available right now. Check [/jobs](/jobs) for new listings.`;
      }
      const best = jobs[0];
      return `Based on current listings, here's a great opportunity:\n\n🎯 **${best.title}** at **${best.companyName}**\n📍 ${best.location || 'Ethiopia'} · ${best.jobType || 'Full-time'}\n\nWould you like to apply? 👉 [Open job listing →](/jobs/${best.id})\n\nOn that page, click **Apply** to submit your application. You can add a cover letter to boost your chances! ✉️`;
    } catch {
      return `Visit [/jobs](/jobs) to find the best opportunities for you. Click "Apply" on any listing to submit your application.`;
    }
  }

  // ── ACTION: Recommend jobs for me ────────────────────────────────────────
  if (/recommend (jobs?|roles?|positions?)|job recommendations?|suggest (jobs?|roles?)|best (jobs?|matches?) for me/i.test(q)) {
    if (!user) {
      return `[Sign up or log in](/login) to get personalized AI job recommendations based on your skills and experience.`;
    }
    try {
      // Get user skills for keyword matching
      const userSkills = await sql`
        SELECT s.name FROM user_skills us
        JOIN skills s ON s.id = us.skill_id
        JOIN job_seeker_profiles jsp ON jsp.id = jss.seeker_id
        WHERE jsp.user_id = ${user.id}
        LIMIT 3
      `;
      const skillKeywords = userSkills.map((s) => s.name as string);

      let jobs: any[];
      if (skillKeywords.length > 0) {
        // Match jobs that require user's top skills
        jobs = await sql`
          SELECT DISTINCT j.id, j.title, j.company_name, j.location, j.job_type
          FROM jobs j
          JOIN job_skills js ON js.job_id = j.id
          JOIN skills s ON s.id = js.skill_id
          WHERE j.is_active = true
          AND LOWER(s.name) = ANY(${skillKeywords.map((k) => k.toLowerCase())})
          ORDER BY j.created_at DESC LIMIT 3
        `;
      } else {
        jobs = await sql`
          SELECT id, title, company_name, location, job_type
          FROM jobs WHERE is_active = true
          ORDER BY created_at DESC LIMIT 3
        `;
      }

      if (jobs.length === 0) {
        return `No matching jobs found yet. Visit [/jobs](/jobs) to browse all listings, or add more skills to your profile at [/profile](/profile).`;
      }

      const jobList = jobs
        .map(
          (j, i) =>
            `**${i + 1}. ${j.title}** — ${j.companyName}\n   📍 ${j.location || 'Ethiopia'} · ${j.jobType || 'Full-time'}\n   👉 [Apply →](/jobs/${j.id})`
        )
        .join('\n\n');

      return `Here are **${jobs.length} recommended jobs** based on your skills:\n\n${jobList}\n\n🔍 [See all AI-matched recommendations →](/dashboard)`;
    } catch {
      return `Your personalized recommendations are at [/dashboard](/dashboard). Complete your profile at [/profile](/profile) for better matches.`;
    }
  }

  // ── Greetings ─────────────────────────────────────────────────────────────
  if (/^(hi|hello|hey|selam|salam|good\s*(morning|afternoon|evening)|howdy|greetings|yo\b|sup\b)/i.test(q)) {
    return user
      ? `Hi ${user.name}! 👋 I'm your AI career assistant for AI Job Match. I can help you with jobs, match scores, skill gaps, applications, profile tips, and anything about this platform. What would you like to know?`
      : `Hi there! 👋 I'm the AI career assistant for AI Job Match — an AI-powered job matching platform. I can help you find jobs, understand how our AI works, or get you started. What would you like to know?`;
  }

  // ── Platform overview ─────────────────────────────────────────────────────
  if (/what is (this|the) platform|about this|what does.*do|tell me about|overview|purpose/i.test(q)) {
    return `AI Job Match is an enterprise AI-powered recruitment platform that connects job seekers with employers in Ethiopia and East Africa. It uses semantic AI matching (embedding vectors + keyword + behavioral signals) to rank jobs by how well they fit your profile. Key features: AI job recommendations, skill gap analysis, application tracking, career path intelligence, employer hiring analytics, and real-time notifications.`;
  }

  // ── Who built it ──────────────────────────────────────────────────────────
  if (/who (built|made|created|developed|designed|wrote)|developer|team|author|internship/i.test(q)) {
    return `AI Job Match was built by two engineers as an enterprise internship project:\n\n• **AYinadis** — AI Search, Candidate Intelligence & Platform Infrastructure: semantic search, embedding pipeline, match scoring, candidate dashboard, applications system, and search analytics.\n\n• **Abebech** — Employer Intelligence & Analytics: employer dashboard, job management, applicant pipelines, recommendation engine, skill gap AI, hiring analytics, and career intelligence.\n\nThe platform is built with Next.js 16, TypeScript, PostgreSQL with pgvector, and follows production-quality enterprise engineering standards.`;
  }

  // ── Technology stack ──────────────────────────────────────────────────────
  if (/tech(nology)?|stack|built with|framework|language|database|tool/i.test(q)) {
    return `The platform uses:\n• **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Material UI, Redux Toolkit, Framer Motion\n• **Backend**: Next.js API Routes (Node.js)\n• **Database**: PostgreSQL (Neon) with pgvector for semantic search\n• **AI**: Transformers.js (Xenova/all-MiniLM-L6-v2) for embeddings, cosine similarity for matching\n• **ORM**: Drizzle ORM\n• **Auth**: JWT with HTTP-only cookies, bcryptjs, RBAC\n• **Queues**: BullMQ + Redis (optional)\n• **Deployment**: Vercel + Neon PostgreSQL`;
  }

  // ── AI matching ───────────────────────────────────────────────────────────
  if (/how.*match|match.*work|ai.*match|match.*score|score.*work|semantic|embedding|vector|algorithm|ranking|hybrid/i.test(q)) {
    return `Our AI matching uses a 3-layer hybrid scoring formula:\n\n**Final Score = (0.65 × Semantic) + (0.25 × Keyword) + (0.10 × Behavioral)**\n\n• **Semantic (65%)**: Cosine similarity between your profile embedding and the job description embedding — both generated using the all-MiniLM-L6-v2 model\n• **Keyword (25%)**: How many search query terms appear in the job title, description, and company\n• **Behavioral (10%)**: Your saved jobs, applications, and interaction history\n\nScores range 0–100%. A score above 70% means strong alignment. Complete your profile at /profile to improve your scores.`;
  }

  // ── Skill gap ─────────────────────────────────────────────────────────────
  if (/skill\s*gap|missing skill|skill.*analysis|what skill|learn|upskill|course|recommendation.*skill/i.test(q)) {
    return `The Skill Gap Analyzer compares your profile skills against a job's required skills in three categories:\n\n✅ **Matched** — skills you already have\n⚠️ **Partial** — skills with similar but not exact names\n❌ **Missing** — skills the job needs that you don't have yet\n\nFor each missing skill, the platform shows learning links from Coursera, Udemy, and YouTube. It also estimates weeks needed to close the gap.\n\nTo see your skill gap: go to /jobs, open any listing, and click the "Skill Gap Analysis" button.`;
  }

  // ── Job search ────────────────────────────────────────────────────────────
  if (/find|search|browse|look.*job|job.*search|available|listing|filter/i.test(q)) {
    try {
      const [jobs, types] = await Promise.all([
        sql`SELECT COUNT(*)::int as count FROM jobs WHERE is_active = true`,
        sql`SELECT job_type, COUNT(*)::int as count FROM jobs WHERE is_active = true GROUP BY job_type ORDER BY count DESC LIMIT 5`,
      ]);
      const typeBreakdown = types.map((t) => `${t.jobType}: ${t.count}`).join(', ');
      return `We currently have **${jobs[0]?.count ?? 0} active job listings**. Job types available: ${typeBreakdown || 'full-time, part-time, contract, remote'}.\n\nBrowse jobs at /jobs. You can filter by:\n• Job type (full-time, part-time, contract, remote)\n• Experience level (entry, mid, senior, lead)\n• Location\n• Salary range\n\nJobs are ranked by your AI match score — the higher your score, the better the fit.`;
    } catch {
      return `Browse all active jobs at /jobs. Filter by job type, experience level, location, and salary range. Jobs are ranked by your AI match score based on your profile skills and experience.`;
    }
  }

  // ── Applications ──────────────────────────────────────────────────────────
  if (/apply|application|applied|cover letter|withdraw|track.*application|application.*track/i.test(q)) {
    if (user && (user.role.includes('seeker') || user.role.includes('candidate') || user.role === 'job_seeker')) {
      try {
        const apps = await sql`
          SELECT status, COUNT(*)::int as count 
          FROM applications WHERE seeker_id = ${user.id} 
          GROUP BY status
        `;
        const total = apps.reduce((s, a) => s + (a.count as number), 0);
        const breakdown = apps.map((a) => `${a.status}: ${a.count}`).join(', ');
        return `You have **${total} application${total !== 1 ? 's' : ''}** so far${breakdown ? ` (${breakdown})` : ''}.\n\nTrack them all at /applications. Application statuses:\n• **applied** — submitted, waiting for review\n• **reviewed** — employer has seen your application\n• **shortlisted** — you're in the running\n• **rejected** — not selected this time\n• **hired** — congratulations! 🎉\n\nTo apply: browse /jobs → open a listing → click "Apply" → optionally add a cover letter → submit.`;
      } catch {
        // fallthrough
      }
    }
    return `To apply for jobs:\n1. Browse /jobs and find a matching role\n2. Click "Apply" on the job listing\n3. Optionally write a cover letter\n4. Submit your application\n\nTrack all your applications at /applications. Application statuses update in real time as employers review them.`;
  }

  // ── Profile ───────────────────────────────────────────────────────────────
  if (/profile|resume|cv|experience|education|complete.*profile|profile.*complete|bio|linkedin|github/i.test(q)) {
    if (user) {
      return `Your profile is at /profile. A complete profile improves your AI match scores significantly. Add:\n\n• **Skills** with proficiency levels (beginner/intermediate/expert)\n• **Work experience** — company, position, dates, description\n• **Education** — institution, degree, field\n• **Resume URL** — link to your PDF resume\n• **GitHub / LinkedIn URLs**\n• **Job preferences** — salary range, job type, work mode\n• **Anonymous mode** — hides your identity from employers until you apply\n\nThe platform calculates a **profile completeness %** and shows exactly what to add next.`;
    }
    return `Complete your profile at /profile to get better AI job matches. Add your skills, work experience, education, and resume URL. The platform calculates a completeness score and tells you what to add next.`;
  }

  // ── Employer features ─────────────────────────────────────────────────────
  if (/employer|post.*job|hire|hiring|candidate.*rank|applicant|pipeline|talent/i.test(q)) {
    try {
      const jobs = await sql`SELECT COUNT(*)::int as count FROM jobs WHERE is_active = true`;
      return `For employers, AI Job Match provides:\n\n• **Post jobs** at /jobs/create — specify required skills, salary, job type\n• **AI-ranked candidates** — applicants are automatically sorted by match score\n• **Applicant pipeline** at /employer/applications — view all candidates per job\n• **Hiring analytics** — time-to-hire, funnel conversion, candidate quality scores\n• **Employer dashboard** at /employer/jobs — manage all your listings\n• **Talent pool** — save candidates for future roles\n\nCurrently ${jobs[0]?.count ?? 0} active listings on the platform.`;
    } catch {
      return `Employers can post jobs at /jobs/create. Our AI automatically ranks all applicants by match score. The employer dashboard at /employer/jobs shows your full hiring pipeline and analytics.`;
    }
  }

  // ── Recommendations ───────────────────────────────────────────────────────
  if (/recommend|suggestion|personaliz|for me|best.*job|job.*me/i.test(q)) {
    if (user) {
      return `Your personalized job recommendations are on your dashboard at /dashboard. The recommendation engine uses 4 layers:\n\n1. **Content-based** — matches your skills, title, experience, education\n2. **Behavioral** — learns from jobs you've clicked, saved, and applied to\n3. **Collaborative** — "users with similar profiles also applied here"\n4. **Career intelligence** — suggests jobs that fit your career growth path\n\nComplete your profile at /profile to improve recommendation quality.`;
    }
    return `Create an account and complete your profile to get personalized AI job recommendations. The system learns from your skills, experience, and behavior to surface the best opportunities for you.`;
  }

  // ── Saved jobs ────────────────────────────────────────────────────────────
  if (/save|saved|bookmark|favorite|wishlist/i.test(q)) {
    return `You can save jobs to review later by clicking the bookmark icon on any job card. View all saved jobs at /saved-jobs.\n\nSaving jobs also improves your AI recommendations — the behavioral learning system uses saved jobs as a signal that you're interested in that type of role.`;
  }

  // ── Notifications ─────────────────────────────────────────────────────────
  if (/notif|alert|update|email.*notif|real.*time/i.test(q)) {
    return `Notifications are available at /notifications. You'll receive alerts for:\n\n• Application status changes (reviewed, shortlisted, hired, rejected)\n• New job matches that fit your profile\n• Employer messages\n• Platform updates\n\nCheck the bell icon in the navigation bar to see unread notifications. Mark all as read or clear all from the notifications page.`;
  }

  // ── Career intelligence ───────────────────────────────────────────────────
  if (/career|path|growth|roadmap|future|promotion|progression|salary.*growth/i.test(q)) {
    return `The Career Intelligence system provides:\n\n• **Career roadmap** — visual path showing current → mid → senior → lead progression\n• **Skill recommendations** — what to learn to advance to the next level\n• **Salary intelligence** — expected salary ranges at each career stage\n• **Market insights** — which skills are in high demand in your field\n• **Learning resources** — curated Coursera, Udemy, and YouTube links\n\nAccess career intelligence from your dashboard at /dashboard.`;
  }

  // ── Auth / account ────────────────────────────────────────────────────────
  if (/login|sign in|sign up|register|account|password|logout|forgot/i.test(q)) {
    if (user) {
      return `You're currently logged in as **${user.name}** (${user.role}). To logout, click the logout button in the navigation bar. To change your password, go to /profile → settings, or use the forgot password link on the login page.`;
    }
    return `To get started:\n• **Sign up** at /login (click "Sign Up") — choose Job Seeker or Employer role\n• **Log in** at /login with your email and password\n• **Forgot password** — use the forgot password link on the login page\n\nNew accounts automatically get a profile created. Complete it at /profile to unlock AI matching.`;
  }

  // ── Getting started ───────────────────────────────────────────────────────
  if (/get.*start|how.*use|new.*here|first.*time|begin|onboard/i.test(q)) {
    return `Welcome! Here's how to get started:\n\n**For Job Seekers:**\n1. Create an account at /login\n2. Complete your profile at /profile (add skills, experience, education)\n3. Browse AI-matched jobs at /jobs\n4. Apply with one click and track at /applications\n\n**For Employers:**\n1. Create an employer account at /login\n2. Post your first job at /jobs/create\n3. View AI-ranked applicants at /employer/jobs\n4. Manage your pipeline at /employer/applications\n\nThe more complete your profile, the better your AI match scores!`;
  }

  // ── Platform stats ────────────────────────────────────────────────────────
  if (/how many|stats?|statistics|numbers|total|users|listings/i.test(q)) {
    try {
      const [users, jobs, apps] = await Promise.all([
        sql`SELECT COUNT(*)::int as count FROM users`,
        sql`SELECT COUNT(*)::int as count FROM jobs WHERE is_active = true`,
        sql`SELECT COUNT(*)::int as count FROM applications`,
      ]);
      return `**Platform Statistics:**\n• 👥 ${users[0]?.count ?? 0} registered users\n• 💼 ${jobs[0]?.count ?? 0} active job listings\n• 📝 ${apps[0]?.count ?? 0} total applications submitted\n\nThe platform processes AI embeddings for every job and profile to enable semantic matching. Match scores are calculated in real time using cosine similarity.`;
    } catch {
      return `The platform connects job seekers with employers using AI-powered matching. Sign up to see personalized job recommendations based on your unique skill profile.`;
    }
  }

  // ── Salary ────────────────────────────────────────────────────────────────
  if (/salary|pay|compensation|earn|wage|income/i.test(q)) {
    try {
      const s = await sql`
        SELECT 
          AVG(salary_min)::int as avg_min, 
          AVG(salary_max)::int as avg_max,
          MIN(salary_min)::int as min_min,
          MAX(salary_max)::int as max_max
        FROM jobs WHERE is_active = true AND salary_min IS NOT NULL
      `;
      if (s[0]?.avg_min) {
        return `**Salary insights from current listings:**\n• Average range: ${s[0].avg_min.toLocaleString()} – ${(s[0].avg_max ?? 0).toLocaleString()} ETB/month\n• Full range: ${(s[0].min_min ?? 0).toLocaleString()} – ${(s[0].max_max ?? 0).toLocaleString()} ETB/month\n\nFilter jobs by minimum salary on the /jobs page. Set your salary preferences in your profile at /profile → Job Preferences to get better-matched recommendations.`;
      }
    } catch { /* fallthrough */ }
    return `Salary information is shown on each job listing. Filter jobs by salary range at /jobs. Set your salary expectations in your profile to get better matches.`;
  }

  // ── Privacy / security ────────────────────────────────────────────────────
  if (/privacy|security|data|safe|protect|gdpr|anonymous/i.test(q)) {
    return `Your data is protected with enterprise-grade security:\n\n• **JWT authentication** with HTTP-only cookies (no XSS exposure)\n• **bcryptjs** password hashing\n• **RBAC** role-based access control\n• **Anonymous mode** — hide your identity from employers until you choose to apply\n• **GDPR compliance** — data export and deletion rights\n• **Encrypted connections** via HTTPS and SSL database connections\n\nYour profile embeddings are stored as vectors — they cannot be reverse-engineered back to your personal data.`;
  }

  // ── Dashboard ─────────────────────────────────────────────────────────────
  if (/dashboard|home.*page|main.*page|overview/i.test(q)) {
    if (user?.role.includes('seeker') || user?.role === 'job_seeker') {
      return `Your candidate dashboard at /dashboard shows:\n\n• **Application tracker** — recent applications and status\n• **AI job recommendations** — personalized job matches\n• **Trending skills** — what skills are in demand\n• **Profile completeness** — tips to improve your match scores\n• **Notifications** — alerts about your applications\n\nEverything updates in real time based on your activity.`;
    }
    if (user?.role.includes('employer')) {
      return `Your employer dashboard at /dashboard shows:\n\n• **Hiring overview** — active jobs and applicant counts\n• **Trending skills** — what candidates have\n• **Recent activity** — new applications and messages\n\nFor detailed hiring analytics, go to /employer/jobs.`;
    }
    return `The dashboard at /dashboard is your personalized home page. Job seekers see AI recommendations and application tracking. Employers see their hiring pipeline and candidate insights.`;
  }

  // ── Thank you / positive ─────────────────────────────────────────────────
  if (/thank|thanks|great|awesome|perfect|excellent|good job|well done|helpful|nice/i.test(q)) {
    return `You're welcome! 😊 I'm here whenever you need help. Good luck with your ${user?.role.includes('employer') ? 'hiring' : 'job search'}!`;
  }

  // ── What can you do ──────────────────────────────────────────────────────
  if (/what can you|capabilities|help.*with|what.*know|features/i.test(q)) {
    return `I can answer questions about:\n\n🔍 **Job search** — finding, filtering, and applying to jobs\n🤖 **AI matching** — how match scores work\n📊 **Skill gap analysis** — missing skills and learning resources\n👤 **Profile** — tips to improve your profile\n📝 **Applications** — tracking and managing applications\n🏢 **Employers** — posting jobs and finding candidates\n📈 **Career intelligence** — career paths and salary insights\n🔔 **Notifications** — alerts and updates\n🔐 **Security** — privacy and data protection\n📱 **Platform features** — any aspect of AI Job Match\n\nJust ask me anything!`;
  }

  // ── Admin / monitoring ───────────────────────────────────────────────────
  if (/admin|monitor|queue|worker|health|system.*status|infrastructure/i.test(q)) {
    return `Admin features are available at /admin for administrators:\n\n• **Queue monitoring** — BullMQ job queues (embedding, recommendation, notification)\n• **AI monitoring** — embedding generation health and latency\n• **System health** — API performance, database connections\n• **Audit logs** — track role changes, job edits, authentication events\n• **Fraud detection** — suspicious activity monitoring\n• **Search analytics** — query patterns and performance\n\nOnly admin-role accounts can access the admin dashboard.`;
  }

  // ── Fallback — helpful and contextual ──────────────────────────────────
  // Try to find any job-related keywords and respond helpfully
  const jobKeywords = ['job', 'work', 'career', 'skill', 'hire', 'employ', 'salary', 'resume', 'apply', 'interview', 'cv'];
  const isJobRelated = jobKeywords.some(kw => q.includes(kw));

  if (isJobRelated) {
    try {
      const jobs = await sql`SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true`;
      return `I can help with that! Here's what I know:\n\nWe have **${jobs[0]?.count ?? 0} active job listings** on the platform.\n\n${user ? `As **${user.name}**, you can:\n• Browse jobs matching your profile: [/jobs](/jobs)\n• Check your AI recommendations: [/dashboard](/dashboard)\n• View your skill gaps: [/career-roadmap](/career-roadmap)\n• Track applications: [/applications](/applications)` : 'To get started:\n• Browse all jobs: [/jobs](/jobs)\n• Create an account for AI matching: [/login](/login)'}\n\nWhat specifically would you like help with?`;
    } catch {
      return user
        ? `I can help! Try:\n• [Browse jobs →](/jobs)\n• [Your dashboard →](/dashboard)\n• [Career roadmap →](/career-roadmap)\n• [Your applications →](/applications)\n\nWhat would you like to know more about?`
        : `I can help! Browse jobs at [/jobs](/jobs) or [create an account](/login) for personalized AI job matching.`;
    }
  }

  // Genuinely general fallback — answer directly
  return `I'm the AI career assistant for **AI Job Match** — an AI-powered job matching platform. I can answer questions about:\n\n💼 **Jobs** — finding, filtering, applying\n🤖 **AI Matching** — how scores work, embeddings\n📊 **Skill Gap Analysis** — what to learn\n👤 **Your Profile** — how to improve it\n📝 **Applications** — tracking status\n🏢 **Employers** — posting jobs, ranking candidates\n📈 **Career Paths** — progression and salary\n\nYou asked: *"${message.length > 100 ? message.slice(0, 100) + '...' : message}"*\n\nCould you rephrase that? I'm happy to help with anything about your job search or this platform.`;
}

function handleAmharic(message: string, user: ChatUser | null): string {
  const q = message;

  if (/ሰላም|ሃይ|ሃሎ/.test(q)) {
    return user
      ? `ሰላም ${user.name}! 👋 የAI Job Match AI ረዳት ነኝ። ስለ ስራ ፍለጋ፣ AI ማዛመጃ፣ ክህሎት ትንተና፣ ወይም ስለ ፕላትፎርሙ ማንኛውም ጥያቄ ልረዳዎ እችላለሁ።`
      : `ሰላም! 👋 የAI Job Match AI ረዳት ነኝ። ስለ ስራ ፍለጋ፣ AI ማዛመጃ ሥርዓት ወይም ፕላትፎርሙን እንዴት መጠቀም እንደሚቻል ልረዳዎ እችላለሁ።`;
  }

  if (/ስራ|ሥራ|ሥርዓ|ፈልግ/.test(q)) {
    return `ስራዎችን ለማግኘት /jobs ይጎብኙ። AI ሥርዓታችን ስራዎችን በማዛመጃ ውጤት ይደረድራቸዋል — ፕሮፋይልዎ ሙሉ ሲሆን ውጤቱ ይሻሻላል። በስራ አይነት፣ ደረጃ፣ ቦታ እና ደሞዝ ልትፈልጉ ይችላሉ።`;
  }

  if (/ፕሮፋይል|ክህሎት|ልምድ/.test(q)) {
    return `ፕሮፋይልዎን /profile ላይ ያሟሉ። ክህሎቶቹን፣ የሥራ ልምዶቹን፣ ትምህርቱን እና የ CV ሊንክዎን ያስገቡ። ፕሮፋይልዎ ሙሉ ሲሆን AI ማዛመጃ ውጤቱ ይሻሻላል።`;
  }

  if (/AI|ማዛመጃ|ውጤት|ሰሜናዊ/.test(q)) {
    return `AI ማዛመጃ ሥርዓቱ ሶስት ነገሮችን ያጣምራል፦ 65% ሴማንቲክ ተመሳሳይነት፣ 25% ቁልፍ ቃል ማዛመጃ፣ 10% የባህሪ ምልክቶች። ውጤቱ 0-100% ነው። ፕሮፋይልዎ ሙሉ ሲሆን ውጤቱ ከፍ ይላል።`;
  }

  if (/ማመልከቻ|አመልክ/.test(q)) {
    return `ለስራ ለማመልከት: /jobs ይጎብኙ → ስራ ይምረጡ → "Apply" ይጫኑ → ሽፋን ደብዳቤ ይፃፉ (ፈቃደኛ ከሆኑ) → ያስገቡ። ማመልከቻዎቹን /applications ላይ ይከታተሉ።`;
  }

  // Generic Amharic fallback
  return `ጥያቄዎ ደርሶኛል። ስለ AI Job Match ፕላትፎርም ማንኛውም ጥያቄ ልረዳዎ እችላለሁ — ስራ ፍለጋ፣ AI ማዛመጃ፣ ፕሮፋይል፣ ማመልከቻ፣ ወይም ሌሎች ጉዳዮች። ምን ማወቅ ይፈልጋሉ?`;
}
