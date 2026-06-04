/**
 * AI Copilot Tool Executor
 *
 * Each tool maps to one intent and calls real platform infrastructure.
 * Tools return structured data + a human-readable summary string.
 */

import { neon } from '@neondatabase/serverless';
import { semanticSearch } from '@backend/lib/search/semantic-search';
import { embeddings } from '@backend/lib/ai/embeddings';
import { getProfileEmbedding, getUserSkills, getJobById, getJobSkills } from '@backend/lib/jobs/service';
import { buildSkillGapReport } from '@backend/lib/matching/skill-gap';
import { embeddingFromJson } from '@backend/lib/matching/embeddings';
import { hybridScore, keywordScore, semanticScore } from '@backend/lib/search/ranking';
import { getBehavioralScore } from '@backend/lib/search/behavioral';
import { toMatchScore } from '@backend/lib/matching/similarity';
import type { ParsedIntent } from './intent-parser';

const sql = neon(process.env.DATABASE_URL!);

export interface ToolResult {
  /** Rendered markdown reply for the user */
  reply: string;
  /** Structured data for the UI to render rich cards */
  data?: Record<string, unknown>;
}

// ── Tool: search_jobs ──────────────────────────────────────────────────────

export async function toolSearchJobs(
  intent: ParsedIntent,
  userId: string | null
): Promise<ToolResult> {
  const { query, entities } = intent;

  try {
    // Build filter set
    const filters: Record<string, string | number | undefined> = {};
    if (entities.location) filters.location = entities.location;
    if (entities.jobType) filters.jobType = entities.jobType;
    if (entities.experienceLevel) filters.experienceLevel = entities.experienceLevel;
    if (entities.salary) filters.salaryMin = entities.salary;

    // Use semantic search to find matching jobs
    let results: { job: any; similarity: number }[] = [];

    if (query) {
      results = await semanticSearch.hybridSearch(
        query,
        {
          location: entities.location,
          jobType: entities.jobType,
          experienceLevel: entities.experienceLevel,
          salaryMin: entities.salary,
        },
        8
      );
    } else {
      // Fallback: fetch recent jobs
      const rows = await sql`
        SELECT j.*, ep."companyName" as company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
        ORDER BY j."createdAt" DESC
        LIMIT 8
      `;
      results = rows.map((r: any) => ({ job: r, similarity: 0 }));
    }

    if (results.length === 0) {
      const filterStr = Object.entries(filters)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      return {
        reply: `I searched for **${query || 'jobs'}**${filterStr ? ` (${filterStr})` : ''} but found no active listings matching those criteria right now.\n\nTry broadening your search — remove the location or salary filter, or check [/jobs](/jobs) to browse all listings.`,
      };
    }

    // If user is logged in, add their match scores
    let profileEmbedding: number[] | null = null;
    if (userId) {
      profileEmbedding = await getProfileEmbedding(userId);
    }

    const jobLines = await Promise.all(
      results.map(async (r, i) => {
        let score = r.similarity > 0 ? Math.round(r.similarity * 100) : null;

        if (profileEmbedding && r.job.jobEmbedding) {
          const jobEmb = embeddingFromJson(
            typeof r.job.jobEmbedding === 'string'
              ? r.job.jobEmbedding
              : JSON.stringify(r.job.jobEmbedding)
          );
          if (jobEmb) {
            const semScore = semanticScore(profileEmbedding, jobEmb);
            const kwScore = keywordScore(query || r.job.title, `${r.job.title} ${r.job.description}`);
            const behScore = userId ? await getBehavioralScore(userId, String(r.job.id)) : 0;
            score = Math.round(
              toMatchScore(hybridScore({ semantic: semScore, keyword: kwScore, behavioral: behScore }))
            );
          }
        }

        const company = r.job.company || r.job.employer_company || 'Unknown company';
        const location = r.job.location || 'Not specified';
        const salary =
          r.job.salaryMin && r.job.salaryMax
            ? `${r.job.salaryMin.toLocaleString()}–${r.job.salaryMax.toLocaleString()} ETB`
            : r.job.salaryMin
            ? `From ${r.job.salaryMin.toLocaleString()} ETB`
            : null;

        const scoreTag = score !== null ? ` · **${score}% match**` : '';
        const salaryTag = salary ? ` · ${salary}` : '';

        return `${i + 1}. **[${r.job.title}](/jobs/${r.job.id})** at ${company}${scoreTag}\n   📍 ${location}${salaryTag}`;
      })
    );

    const filterSummary = [
      entities.location && `in **${entities.location}**`,
      entities.jobType && `**${entities.jobType}**`,
      entities.experienceLevel && `**${entities.experienceLevel} level**`,
      entities.salary && `salary above **${entities.salary.toLocaleString()} ETB**`,
    ]
      .filter(Boolean)
      .join(', ');

    const header = `Found **${results.length} job${results.length !== 1 ? 's' : ''}** for **${query || 'your search'}**${filterSummary ? ` ${filterSummary}` : ''}${userId && profileEmbedding ? ' — sorted by your match score' : ''}:\n\n`;

    return {
      reply: header + jobLines.join('\n\n'),
      data: { jobs: results.map((r) => r.job), type: 'job_list' },
    };
  } catch (error) {
    console.error('toolSearchJobs error:', error);
    return {
      reply: `I ran into an issue searching for jobs. You can browse all active listings at [/jobs](/jobs).`,
    };
  }
}

// ── Tool: analyze_profile ──────────────────────────────────────────────────

export async function toolAnalyzeProfile(userId: string): Promise<ToolResult> {
  try {
    const [profileRows, skills, experiences, education] = await Promise.all([
      sql`
        SELECT bio, location, "profileComplete", "experienceLevel", "jobType", "workMode",
               "salaryMin", "salaryMax", "resumeUrl", "linkedinUrl", "githubUrl"
        FROM job_seeker_profiles WHERE "userId" = ${userId}
      `,
      getUserSkills(userId),
      sql`SELECT position, company FROM work_experiences WHERE "jobSeekerId" = ${userId} LIMIT 5`,
      sql`SELECT degree, institution FROM education WHERE "jobSeekerId" = ${userId} LIMIT 3`,
    ]);

    if (!profileRows.length) {
      return {
        reply: `I couldn't find your profile. Please set it up at [/profile](/profile) — a complete profile dramatically improves your match scores.`,
      };
    }

    const p = profileRows[0];
    const completeness = Math.round((p.profileComplete as number) || 0);

    // Identify what's missing
    const missing: string[] = [];
    if (!p.bio) missing.push('bio');
    if (!skills.length) missing.push('skills');
    if (!experiences.length) missing.push('work experience');
    if (!education.length) missing.push('education');
    if (!p.resumeUrl) missing.push('resume URL');
    if (!p.linkedinUrl) missing.push('LinkedIn URL');

    const hasEmbedding = !!(await getProfileEmbedding(userId));

    let strengthLabel = '🔴 Weak';
    if (completeness >= 80) strengthLabel = '🟢 Strong';
    else if (completeness >= 50) strengthLabel = '🟡 Moderate';

    const skillList = skills.length
      ? skills
          .slice(0, 8)
          .map((s) => `\`${s.name}\``)
          .join(' ')
      : '_None added yet_';

    const expList = experiences.length
      ? experiences.map((e: any) => `${e.position} at ${e.company}`).join(', ')
      : '_None added yet_';

    const reply = [
      `## Your Profile Analysis`,
      ``,
      `**Completeness: ${completeness}%** ${strengthLabel}`,
      `**AI Embeddings: ${hasEmbedding ? '✅ Generated' : '❌ Not yet generated — add more profile info'}**`,
      ``,
      `**Skills (${skills.length}):** ${skillList}`,
      `**Experience:** ${expList}`,
      `**Location:** ${p.location || '_Not set_'}`,
      `**Preferences:** ${p.jobType || 'any'} · ${p.workMode || 'any'} · ${p.experienceLevel || 'any level'}`,
      ``,
      missing.length
        ? `**To improve your match scores, add:** ${missing.join(', ')}\n\n[Complete your profile →](/profile)`
        : `✅ Your profile looks complete. Browse [recommended jobs](/dashboard) or check your [skill gap](/jobs).`,
    ].join('\n');

    return { reply, data: { type: 'profile_analysis', completeness, missing, skills } };
  } catch (error) {
    console.error('toolAnalyzeProfile error:', error);
    return { reply: `I couldn't load your profile right now. Try visiting [/profile](/profile) directly.` };
  }
}

// ── Tool: get_recommendations ──────────────────────────────────────────────

export async function toolGetRecommendations(userId: string): Promise<ToolResult> {
  try {
    const profileEmbedding = await getProfileEmbedding(userId);

    if (!profileEmbedding) {
      return {
        reply: `Your profile doesn't have an AI embedding yet — this means I can't generate personalized recommendations.\n\nTo fix this: go to [/profile](/profile), add your skills, bio, and work experience, then save. The embedding will be generated automatically.`,
      };
    }

    const results = await semanticSearch.searchJobs(profileEmbedding, 6, 0.35);

    if (!results.length) {
      return {
        reply: `No strong matches found for your current profile. This usually means your profile needs more detail.\n\nAdd skills and work experience at [/profile](/profile) to get better recommendations.`,
      };
    }

    const userSkills = await getUserSkills(userId);
    const skillNames = userSkills.map((s) => s.name.toLowerCase());

    const lines = await Promise.all(
      results.map(async (r, i) => {
        const jobSkills = await getJobSkills(String(r.job.id));
        const matching = jobSkills.filter((js) =>
          skillNames.some(
            (us) => us.includes(js.name.toLowerCase()) || js.name.toLowerCase().includes(us)
          )
        );
        const missing = jobSkills
          .filter(
            (js) =>
              !skillNames.some(
                (us) => us.includes(js.name.toLowerCase()) || js.name.toLowerCase().includes(us)
              )
          )
          .slice(0, 2);

        const behScore = await getBehavioralScore(userId, String(r.job.id));
        const score = Math.round(
          toMatchScore(
            hybridScore({
              semantic: r.similarity,
              keyword: 0,
              behavioral: behScore,
            })
          )
        );

        const matchTag = matching.length
          ? `✓ ${matching
              .slice(0, 3)
              .map((s) => s.name)
              .join(', ')}`
          : '';
        const missingTag = missing.length
          ? `⚠ missing ${missing.map((s) => s.name).join(', ')}`
          : '';
        const company = r.job.company || 'Unknown company';

        return `${i + 1}. **[${r.job.title}](/jobs/${r.job.id})** at ${company} — **${score}% match**\n   ${[matchTag, missingTag].filter(Boolean).join(' · ')}`;
      })
    );

    return {
      reply: `Here are your **top ${results.length} AI-matched jobs** based on your profile:\n\n${lines.join('\n\n')}\n\nSee full recommendations on your [dashboard →](/dashboard)`,
      data: { type: 'recommendations', jobs: results.map((r) => r.job) },
    };
  } catch (error) {
    console.error('toolGetRecommendations error:', error);
    return { reply: `Couldn't load recommendations right now. Try your [dashboard](/dashboard) directly.` };
  }
}

// ── Tool: skill_gap ────────────────────────────────────────────────────────

export async function toolSkillGap(userId: string, jobId?: string): Promise<ToolResult> {
  try {
    const userSkills = await getUserSkills(userId);

    if (!userSkills.length) {
      return {
        reply: `You don't have any skills in your profile yet. Add them at [/profile](/profile) to see your skill gap analysis.`,
      };
    }

    if (!jobId) {
      // Show overall skill market gap — what top jobs require that user lacks
      const topJobs = await sql`
        SELECT j.id, j.title FROM jobs j WHERE j."isActive" = true ORDER BY j."createdAt" DESC LIMIT 5
      `;

      if (!topJobs.length) {
        return { reply: `No active jobs found to analyze your skill gap against.` };
      }

      const skillCounts: Record<string, number> = {};
      for (const job of topJobs) {
        const jSkills = await getJobSkills(String(job.id));
        for (const s of jSkills) {
          skillCounts[s.name] = (skillCounts[s.name] || 0) + 1;
        }
      }

      const userSkillNames = userSkills.map((s) => s.name.toLowerCase());
      const topRequired = Object.entries(skillCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      const gaps = topRequired.filter(
        ([name]) =>
          !userSkillNames.some((us) => us.includes(name.toLowerCase()) || name.toLowerCase().includes(us))
      );

      const hasSkills = topRequired.filter(
        ([name]) =>
          userSkillNames.some((us) => us.includes(name.toLowerCase()) || name.toLowerCase().includes(us))
      );

      return {
        reply: [
          `## Your Skill Gap (vs Top Jobs)`,
          ``,
          `**Your skills:** ${userSkills
            .slice(0, 6)
            .map((s) => `\`${s.name}\``)
            .join(' ')}`,
          ``,
          `**✅ You have (in demand):** ${
            hasSkills.length
              ? hasSkills
                  .slice(0, 5)
                  .map(([n]) => `\`${n}\``)
                  .join(' ')
              : '_None matched_'
          }`,
          ``,
          `**❌ Most demanded skills you lack:**`,
          gaps.length
            ? gaps
                .slice(0, 6)
                .map(([name, count]) => `• \`${name}\` — needed in ${count} of ${topJobs.length} top jobs`)
                .join('\n')
            : '✅ You already have all the top required skills!',
          ``,
          `Open a specific job at [/jobs](/jobs) and click "Skill Gap" for a detailed analysis.`,
        ].join('\n'),
        data: { type: 'skill_gap_summary', gaps, has: hasSkills },
      };
    }

    // Specific job skill gap
    const job = await getJobById(jobId);
    if (!job) {
      return { reply: `I couldn't find that job. Browse active listings at [/jobs](/jobs).` };
    }

    const profileEmbedding = await getProfileEmbedding(userId);
    const jobEmbedding = job.id
      ? embeddingFromJson(
          await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId}`.then(
            (r) => r[0]?.jobEmbedding as string | null
          )
        )
      : null;

    const report = await buildSkillGapReport(
      jobId,
      job.skills.map((s) => ({ name: s.name, importance: s.importance })),
      userSkills.map((s) => ({ name: s.name, proficiency: s.proficiency })),
      profileEmbedding,
      jobEmbedding
    );

    const matchLabel =
      report.matchScore >= 75 ? '🟢 Strong' : report.matchScore >= 50 ? '🟡 Moderate' : '🔴 Weak';

    return {
      reply: [
        `## Skill Gap: ${job.title}`,
        ``,
        `**Match Score: ${report.matchScore}%** ${matchLabel}`,
        ``,
        report.matched.length
          ? `**✅ You have (${report.matched.length}):** ${report.matched.map((s) => `\`${s.skill}\``).join(' ')}`
          : '',
        report.partial.length
          ? `**⚠️ Partial match (${report.partial.length}):** ${report.partial.map((s) => `\`${s.skill}\``).join(' ')}`
          : '',
        report.missing.length
          ? `**❌ Missing (${report.missing.length}):** ${report.missing.map((s) => `\`${s.skill}\``).join(' ')}`
          : '✅ No missing skills!',
        ``,
        (report.estimatedWeeksToClose ?? 0) > 0
          ? `**Estimated time to close gap:** ~${report.estimatedWeeksToClose} weeks`
          : '',
      ]
        .filter((l) => l !== '')
        .join('\n'),
      data: { type: 'skill_gap', report, job },
    };
  } catch (error) {
    console.error('toolSkillGap error:', error);
    return { reply: `Couldn't run skill gap analysis right now. Try [/jobs](/jobs) directly.` };
  }
}

// ── Tool: career_path ──────────────────────────────────────────────────────

export async function toolCareerPath(userId: string): Promise<ToolResult> {
  try {
    const profileRows = await sql`
      SELECT "experienceLevel", "jobType"
      FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1
    `;

    if (!profileRows.length) {
      return {
        reply: `Set up your profile at [/profile](/profile) to get a personalized career roadmap.`,
      };
    }

    const p = profileRows[0];
    const skills = await getUserSkills(userId);
    const skillNames = skills.map((s) => s.name);
    const level = (p.experienceLevel as string) || 'entry';

    // Get next-level jobs from DB for real data
    const levelOrder = ['entry', 'junior', 'mid', 'senior', 'lead', 'principal'];
    const currentIdx = levelOrder.findIndex((l) => level.toLowerCase().includes(l));
    const nextLevel = levelOrder[Math.min(currentIdx + 1, levelOrder.length - 1)];
    const targetLevel = levelOrder[Math.min(currentIdx + 2, levelOrder.length - 1)];

    const nextJobs = await sql`
      SELECT j.id, j.title, j."experienceLevel", ep."companyName" as company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true AND j."experienceLevel" = ${nextLevel}
      LIMIT 3
    `;

    const marketSkills = await sql`
      SELECT s.name, COUNT(*)::int as demand
      FROM job_skills js
      JOIN skills s ON s.id = js."skillId"
      JOIN jobs j ON j.id = js."jobId"
      WHERE j."isActive" = true AND j."experienceLevel" = ${nextLevel}
      GROUP BY s.name
      ORDER BY demand DESC
      LIMIT 8
    `;

    const skillGap = marketSkills
      .filter(
        (ms: any) =>
          !skillNames.some(
            (us) =>
              us.toLowerCase().includes(ms.name.toLowerCase()) ||
              ms.name.toLowerCase().includes(us.toLowerCase())
          )
      )
      .slice(0, 4);

    const jobLinks = nextJobs.length
      ? nextJobs.map((j: any) => `• [${j.title}](/jobs/${j.id}) at ${j.company || 'Unknown'}`).join('\n')
      : '• No active listings at that level right now — check back soon';

    return {
      reply: [
        `## Your Career Roadmap`,
        ``,
        `**Current level:** ${level} ${p.jobType ? `· ${p.jobType}` : ''}`,
        `**Next milestone:** ${nextLevel}`,
        `**Target:** ${targetLevel}`,
        ``,
        `**Your skills (${skillNames.length}):** ${skillNames.slice(0, 6).map((s) => `\`${s}\``).join(' ')}`,
        ``,
        skillGap.length
          ? `**Skills to learn for ${nextLevel} roles:**\n${skillGap.map((s: any) => `• \`${s.name}\` — ${s.demand} active jobs need this`).join('\n')}`
          : `✅ You already have the skills needed for ${nextLevel} roles!`,
        ``,
        nextJobs.length ? `**${nextLevel} jobs you can target now:**\n${jobLinks}` : '',
      ]
        .filter((l) => l !== '')
        .join('\n'),
      data: { type: 'career_path', level, nextLevel, skillGap, nextJobs },
    };
  } catch (error) {
    console.error('toolCareerPath error:', error);
    return { reply: `Couldn't generate your career roadmap right now. Try again shortly.` };
  }
}
