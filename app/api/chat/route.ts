export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { smartReply } from '@/lib/chat/smart-engine';

/**
 * POST /api/chat
 * Body: { message: string, history?: { role: 'user'|'assistant', content: string }[] }
 *
 * Priority order:
 * 1. Google Gemini — set GEMINI_API_KEY (free at aistudio.google.com)
 * 2. OpenAI — set OPENAI_API_KEY
 * 3. Comprehensive smart engine — always works, covers all platform topics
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
        console.error('Gemini unavailable:', err instanceof Error ? err.message : err);
        // Fall through silently
      }
    }

    // 2. Try OpenAI
    if (process.env.OPENAI_API_KEY) {
      try {
        const reply = await callOpenAI(message, history, user);
        return NextResponse.json({ reply, source: 'openai' });
      } catch (err) {
        console.warn('OpenAI failed:', err);
      }
    }

    // 3. Comprehensive smart engine (always works)
    const reply = await smartReply(message, user);
    return NextResponse.json({ reply, source: 'smart' });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}

function buildSystemPrompt(user: { name: string; role: string } | null): string {
  return `You are an AI career assistant for "AI Job Match" — an AI-powered job matching platform for Ethiopia and East Africa.

Features: semantic job matching (embeddings), skill gap analysis, application tracking, career path intelligence, employer hiring analytics.
Tech stack: Next.js 16, TypeScript, PostgreSQL + pgvector, Transformers.js embeddings, Material UI.
Built by AYinadis (AI search, candidate intelligence) and Abebech (employer intelligence, analytics).

${user ? `Current user: ${user.name} (${user.role})` : 'User is not logged in.'}

Answer questions about this platform. Respond in the SAME language the user writes in (Amharic, English, etc.). Be concise — 2-3 sentences max unless more detail is needed.`;
}

async function callGemini(
  message: string,
  history: { role: string; content: string }[],
  user: { name: string; role: string } | null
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
    generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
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
