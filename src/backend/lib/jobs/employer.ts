import { neon } from '@neondatabase/serverless';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

/** jobs.employerId references employer_profiles.id */
export async function getOrCreateEmployerProfileId(
  userId: string,
  companyName: string
): Promise<string> {
  const existing = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${userId}
  `;
  if (existing.length > 0) return String(existing[0].id);

  const id = newId('emp');
  await sql`
    INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
    VALUES (${id}, ${userId}, ${companyName}, NOW(), NOW())
  `;
  return id;
}
