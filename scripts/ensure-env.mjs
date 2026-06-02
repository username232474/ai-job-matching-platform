/**
 * Ensures .env.local has required variables.
 * Run: node scripts/ensure-env.mjs
 */
import { config } from 'dotenv';
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';

const envPath = path.join(process.cwd(), '.env.local');
config({ path: envPath });

let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
let changed = false;

function ensureLine(key, value) {
  const re = new RegExp(`^${key}=`, 'm');
  if (re.test(content)) return;
  content += `${content.endsWith('\n') || content.length === 0 ? '' : '\n'}${key}=${value}\n`;
  changed = true;
  console.log(`✓ Added ${key} to .env.local`);
}

if (!process.env.DATABASE_URL) {
  console.error(`
✗ DATABASE_URL is missing.

1. Create a free database at https://console.neon.tech
2. Copy the connection string (PostgreSQL)
3. Paste into .env.local:

   DATABASE_URL=postgresql://...
`);
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  ensureLine('JWT_SECRET', crypto.randomBytes(32).toString('hex'));
}

if (!/^NEXT_PUBLIC_APP_URL=/m.test(content)) {
  ensureLine('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
}

if (!/^USE_TRANSFORMERS=/m.test(content)) {
  ensureLine('USE_TRANSFORMERS', 'false');
}

if (changed) {
  fs.writeFileSync(envPath, content);
  config({ path: envPath, override: true });
}

console.log(`
Environment check passed:
  DATABASE_URL  ✓
  JWT_SECRET    ✓
  NEXT_PUBLIC_APP_URL  ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}

Next: npm run setup:demo
`);
