import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';
import { config } from 'dotenv';

config({ path: '.env.local' });
config({ path: '.env' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Please add it to .env.local');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function apply() {
  const dir = path.join(process.cwd(), 'src', 'backend', 'drizzle');
  if (!fs.existsSync(dir)) {
    console.error('No drizzle SQL directory found at', dir);
    process.exit(1);
  }

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const filePath = path.join(dir, file);
    console.log('\nApplying', filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    const parts = content.split('--> statement-breakpoint').map(p => p.trim()).filter(Boolean);
    for (const part of parts) {
      try {
        console.log('  Executing statement');
        // Use sql.unsafe to inject the raw statement into the template tag
        // eslint-disable-next-line no-await-in-loop
        await sql`${sql.unsafe(part)}`;
      } catch (err) {
        console.error('  Statement failed:', err);
        process.exit(1);
      }
    }
  }

  console.log('\nAll drizzle SQL files applied successfully');
}

apply().catch(err => {
  console.error('Failed to apply SQL files:', err);
  process.exit(1);
});
