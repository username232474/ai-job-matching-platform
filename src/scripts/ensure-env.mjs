/**
 * Ensures .env.local has required variables.
 * Run: npm run env:check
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

function setLine(key, value) {
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(content)) {
    content = content.replace(re, `${key}=${value}`);
    changed = true;
    console.log(`✓ Updated ${key} in .env.local`);
    return;
  }
  ensureLine(key, value);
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
  ensureLine('USE_TRANSFORMERS', 'true');
}

// Recommend real embeddings for AI search quality (safe: hash fallback remains in code)
if (process.env.USE_TRANSFORMERS === 'false') {
  console.log('ℹ USE_TRANSFORMERS=false — semantic search uses fast hash embeddings. Set true for MiniLM quality.');
}

if (changed) {
  fs.writeFileSync(envPath, content);
  config({ path: envPath, override: true });
}

const storageConfigured =
  !!(process.env.R2_BUCKET && process.env.R2_ENDPOINT) ||
  !!(process.env.AWS_S3_BUCKET && process.env.AWS_ACCESS_KEY_ID);

console.log(`
Environment check passed:
  DATABASE_URL         ✓
  JWT_SECRET           ✓
  NEXT_PUBLIC_APP_URL  ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}
  USE_TRANSFORMERS     ${process.env.USE_TRANSFORMERS ?? 'true'}
  Cloud storage        ${storageConfigured ? '✓ configured' : '○ local uploads only (public/uploads/resumes)'}
  Redis (queues)       ${process.env.REDIS_URL ? '✓' : '○ optional — sync fallback'}
  RESEND (email)       ${process.env.RESEND_API_KEY ? '✓' : '○ optional'}

Next: npm run setup:demo
`);
