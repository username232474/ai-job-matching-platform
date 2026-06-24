import { neon } from '@neondatabase/serverless';
import { randomUUID } from 'crypto';

const sql = neon(process.env.DATABASE_URL!);

/** jobs."employerId" references employer_profiles.id */
export async function getOrCreateEmployerProfileId(
  userId: string,
  companyName = 'My Company'
): Promise<string> {
  const existing = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${userId}
  `;
  if (existing.length > 0) return String(existing[0].id);

  const newId = randomUUID();
  const inserted = await sql`
    INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
    VALUES (${newId}, ${userId}, ${companyName}, NOW(), NOW())
    RETURNING id
  `;
  return String(inserted[0].id);
}
