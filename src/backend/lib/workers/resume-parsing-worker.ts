import { Worker, Job } from 'bullmq';
import { sql } from '@backend/lib/db/client';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';
import { QUEUE_NAMES, type ResumeParsingJob } from '@backend/lib/queues';

/**
 * Processes resume parsing jobs enqueued by the resume upload pipeline.
 * Extracts text from the stored resume URL, parses skills/experience,
 * and writes structured JSON back to job_seeker_profiles.resumeJson.
 */
export function createResumeParsingWorker() {
  if (!process.env.REDIS_URL) {
    console.warn('[ResumeParser] Redis not configured, worker not started.');
    return null;
  }

  const worker = new Worker<ResumeParsingJob>(
    QUEUE_NAMES.RESUME_PARSING,
    async (job: Job<ResumeParsingJob>) => {
      const { userId, resumeUrl } = job.data;
      console.log(`[ResumeParser] Parsing resume for user ${userId}`);

      try {
        // Fetch PDF buffer from storage URL
        const response = await fetch(resumeUrl);
        if (!response.ok) throw new Error(`Failed to fetch resume: ${response.status}`);
        const buffer = Buffer.from(await response.arrayBuffer());

        // Dynamic import keeps pdf-parse out of the Next.js bundle
        const pdfParse = (await import('pdf-parse')).default;
        const parsed = await pdfParse(buffer);
        const rawText = parsed.text ?? '';

        // Naive skill extraction — replace with NLP pipeline in Phase 2
        const commonSkills = [
          'javascript', 'typescript', 'python', 'java', 'react', 'next.js', 'node.js',
          'sql', 'postgresql', 'mongodb', 'redis', 'docker', 'kubernetes', 'aws',
          'git', 'graphql', 'rest api', 'machine learning', 'tensorflow', 'pytorch',
        ];
        const lower = rawText.toLowerCase();
        const extractedSkills = commonSkills.filter(s => lower.includes(s));

        const resumeJson = JSON.stringify({
          rawText: rawText.slice(0, 5000), // cap stored text
          extractedSkills,
          parsedAt: new Date().toISOString(),
        });

        await sql`
          UPDATE job_seeker_profiles
          SET "resumeJson" = ${resumeJson}, "updatedAt" = NOW()
          WHERE "userId" = ${userId}
        `;

        console.log(`[ResumeParser] Done for user ${userId} — found ${extractedSkills.length} skills`);
        return { success: true, userId, skillCount: extractedSkills.length };
      } catch (error) {
        console.error(`[ResumeParser] Failed for user ${userId}:`, error);
        throw error;
      }
    },
    { connection: getRedisConnectionConfig(), concurrency: 2 }
  );

  worker.on('completed', job => console.log(`[ResumeParser] ✓ ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[ResumeParser] ✗ ${job?.id}`, err));

  return worker;
}
