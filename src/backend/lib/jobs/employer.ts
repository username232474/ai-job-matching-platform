import { sql } from '@backend/lib/db/client';
import { randomUUID } from 'crypto';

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
