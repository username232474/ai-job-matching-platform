import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/** jobs.employer_id references employer_profiles.id */
export async function getOrCreateEmployerProfileId(
  userId: string,
  companyName: string
): Promise<string> {
  const existing = await sql`
    SELECT id FROM employer_profiles WHERE user_id = ${userId}
  `;
  if (existing.length > 0) return String(existing[0].id);

  const inserted = await sql`
    INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
    VALUES (${userId}, ${companyName}, NOW(), NOW())
    RETURNING id
  `;
  return String(inserted[0].id);
}
