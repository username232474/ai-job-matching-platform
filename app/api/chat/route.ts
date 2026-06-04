export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { smartReply } from '@backend/lib/chat/smart-engine';
import { parseIntent } from '@backend/lib/chat/intent-parser';
import {
  toolSearchJobs,
  toolAnalyzeProfile,
  toolGetRecommendations,
  toolSkillGap,
  toolCareerPath,
} from '@backend/lib/chat/tools';

/**
 * POST /api/chat
 * Body: { message: string, history?: { role: 'user'|'assistant', content: string }[] }
 *
 * Execution order:
 * 1. Parse intent from message
 * 2. If a known actionable intent → execute tool against real platform data
 * 3. If LLM key available → pass tool result as context to Gemini/OpenAI for a polished reply
 * 4. Otherwise return the tool result directly
 * 5. Fall back to smart-engine for platform FAQ
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const { message, history = [] } = await request.json();

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // ── 1. Parse intent ────────────────────────────────────────────────────
    const intent = parseIntent(message);
    const userId = user?.id ?? null;

    // ── 2. Execute tool if intent is actionable ────────────────────────────
    let toolResult: { reply: string; data?: Record<string, unknown> } | null = null;

    if (intent.type !== 'unknown' && intent.confidence >= 0.7) {
      switch (intent.type) {
        case 'search_jobs':
          toolResult = await toolSearchJobs(intent, userId);
          break;

        case 'analyze_profile':
          if (userId) {
            toolResult = await toolAnalyzeProfile(userId);
          } else {
            toolResult = {
              reply: `You need to be logged in to analyze your profile. [Sign in →](/login)`,
            };
          }
          break;

        case 'get_recommendations':
          if (userId) {
            toolResult = await toolGetRecommendations(userId);
          } else {
            toolResult = {
              reply: `Log in to see your personalized job recommendations. [Sign in →](/login)`,
            };
          }
          break;

        case 'skill_gap': {
          // Extract optional jobId from message ("skill gap for job abc123")
          const jobIdMatch = message.match(/(?:job\s+|for\s+|id[:\s]+)([a-z0-9_-]{6,})/i);
          const jobId = jobIdMatch?.[1] ?? undefined;
          if (userId) {
            toolResult = await toolSkillGap(userId, jobId);
          } else {
            toolResult = { reply: `Log in to see your skill gap analysis. [Sign in →](/login)` };
          }
          break;
        }

        case 'career_path':
          if (userId) {
            toolResult = await toolCareerPath(userId);
          } else {
            toolResult = { reply: `Log in to get your personalized career roadmap. [Sign in →](/login)` };
          }
          break;

        case 'explain_match':
          toolResult = {
            reply: `Your match score is calculated using a **hybrid formula**:\n\n**Final Score = (0.65 × Semantic) + (0.25 × Keyword) + (0.10 × Behavioral)**\n\n• **Semantic (65%)** — cosine similarity between your profile embedding and the job embedding (all-MiniLM-L6-v2)\n• **Keyword (25%)** — how many terms from your search query appear in the job title and description\n• **Behavioral (10%)** — boost if you've saved or applied to similar jobs before\n\nA score above **70%** means strong alignment. Improve your score by completing your [profile →](/profile).`,
          };
          break;
      }
    }

    // ── 3. If tool gave us real data, optionally enhance with LLM ─────────
    if (toolResult) {
      // If an LLM is available, use it to polish the reply with the tool data as context
      if (process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) {
        try {
          const enhancedReply = await enhanceWithLLM(message, toolResult.reply, history, user);
          if (enhancedReply) {
            return NextResponse.json({
              reply: enhancedReply,
              data: toolResult.data,
              source: 'tool+llm',
            });
          }
        } catch {
          // LLM enhancement failed — return raw tool result
        }
      }
      return NextResponse.json({ reply: toolResult.reply, data: toolResult.data, source: 'tool' });
    }

    // ── 4. Try LLM for general questions ─────────────────────────────────
    if (process.env.GEMINI_API_KEY) {
      try {
        const reply = await callGemini(message, history, user);
        return NextResponse.json({ reply, source: 'gemini' });
      } catch (err) {
        console.error('Gemini unavailable:', err instanceof Error ? err.message : err);
      }
    }

    if (process.env.OPENAI_API_KEY) {
      try {
        const reply = await callOpenAI(message, history, user);
        return NextResponse.json({ reply, source: 'openai' });
      } catch (err) {
        console.warn('OpenAI failed:', err);
      }
    }

    // ── 5. Comprehensive smart engine (always works) ──────────────────────
    const reply = await smartReply(message, user);
    return NextResponse.json({ reply, source: 'smart' });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}

// ── LLM helpers ────────────────────────────────────────────────────────────

function buildSystemPrompt(user: { name: string; role: string } | null): string {
  return `You are an AI career assistant for "AI Job Match" — an AI-powered job matching platform for Ethiopia and East Africa.

Features: semantic job matching (embeddings), skill gap analysis, application tracking, career path intelligence, employer hiring analytics.
Tech stack: Next.js 16, TypeScript, PostgreSQL + pgvector, Transformers.js embeddings, Material UI.

${user ? `Current user: ${user.name} (${user.role})` : 'User is not logged in.'}

Rules:
- Respond in the SAME language the user writes in (Amharic, English, etc.)
- Be concise and direct
- When tool data is provided, summarize and present it naturally — do NOT invent data
- If tool data is provided, do not contradict it
- Never say "as an AI" — you are the platform's career assistant`;
}

async function enhanceWithLLM(
  userMessage: string,
  toolData: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null
): Promise<string | null> {
  const prompt = `The user asked: "${userMessage}"\n\nHere is the real data from the platform:\n\n${toolData}\n\nPresent this data naturally and helpfully. Do not add information that isn't in the data above.`;

  if (process.env.GEMINI_API_KEY) {
    try {
      return await callGemini(prompt, history.slice(-4), user, 250);
    } catch {
      // fall through
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      return await callOpenAI(prompt, history.slice(-4), user, 250);
    } catch {
      // fall through
    }
  }

  return null;
}

async function callGemini(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null,
  maxTokens = 300
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY!;
  const isOAuth = apiKey.startsWith('AQ.');

  const contents = [
    { role: 'user', parts: [{ text: buildSystemPrompt(user) }] },
    { role: 'model', parts: [{ text: 'Understood. I am ready to help.' }] },
    ...history.slice(-8).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const body = JSON.stringify({
    contents,
    generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 },
  });

  const models = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-pro'];

  for (const model of models) {
    const url = isOAuth
      ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
      : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (isOAuth) headers['Authorization'] = `Bearer ${apiKey}`;

    const response = await fetch(url, { method: 'POST', headers, body });

    if (response.status === 404) continue;
    if (response.status === 429) throw new Error('RATE_LIMITED');
    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) return text;
  }

  throw new Error('No available Gemini model');
}

async function callOpenAI(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null,
  maxTokens = 300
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
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });

  if (!response.ok) throw new Error(`OpenAI error: ${response.status}`);
  const data = await response.json();
  return data.choices[0].message.content;
}
