#!/usr/bin/env node
/**
 * Platform smoke test — hits key API routes and reports pass/fail.
 * Usage: node src/scripts/platform-test.mjs [baseUrl]
 */
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const BASE = process.argv[2] || 'http://localhost:3000';
const results = [];

function pass(name, detail = '') {
  results.push({ name, ok: true, detail });
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`);
}
function fail(name, detail = '') {
  results.push({ name, ok: false, detail });
  console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
}

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text: text.slice(0, 200) };
}

function getCookie(res) {
  const setCookie = res.headers?.get?.('set-cookie');
  if (!setCookie) return '';
  const match = setCookie.match(/auth_token=([^;]+)/);
  return match ? `auth_token=${match[1]}` : '';
}

async function main() {
  console.log(`\nPlatform test — ${BASE}\n`);

  // 1. Public jobs list
  const jobs = await req('/api/jobs');
  if (jobs.status === 200 && Array.isArray(jobs.json?.jobs)) {
    pass('GET /api/jobs', `${jobs.json.total ?? jobs.json.jobs.length} jobs`);
  } else {
    fail('GET /api/jobs', jobs.json?.error || jobs.text);
  }

  // 2. Login as demo employer
  const loginRes = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'employer@demo.com', password: 'demo1234' }),
  });
  const loginJson = await loginRes.json().catch(() => ({}));
  const employerCookie = getCookie(loginRes);

  if (loginRes.ok && employerCookie) {
    pass('POST /api/login (employer)', loginJson.user?.email || 'ok');
  } else {
    fail('POST /api/login (employer)', loginJson.error || 'no cookie');
  }

  // 3. Employer my jobs
  if (employerCookie) {
    const myJobs = await req('/api/jobs/my', {
      headers: { Cookie: employerCookie },
    });
    if (myJobs.status === 200 && Array.isArray(myJobs.json?.jobs)) {
      pass('GET /api/jobs/my', `${myJobs.json.jobs.length} employer jobs`);
    } else {
      fail('GET /api/jobs/my', myJobs.json?.error || myJobs.text);
    }

    // 4. Create job
    const create = await req('/api/jobs', {
      method: 'POST',
      headers: { Cookie: employerCookie },
      body: JSON.stringify({
        title: `Test Job ${Date.now()}`,
        description: 'Automated platform test job posting.',
        location: 'Remote',
        jobType: 'full-time',
        experienceLevel: 'mid',
        companyName: 'Test Corp',
        skills: [{ name: 'JavaScript', importance: 'must-have' }],
      }),
    });
    if (create.status === 201 && create.json?.jobId) {
      pass('POST /api/jobs (create)', create.json.jobId);

      const myJobs2 = await req('/api/jobs/my', { headers: { Cookie: employerCookie } });
      const found = myJobs2.json?.jobs?.some((j) => j.id === create.json.jobId);
      if (found) pass('My Jobs shows new job');
      else fail('My Jobs shows new job', 'created job not in list');
    } else {
      fail('POST /api/jobs (create)', create.json?.error || create.json?.details || create.text);
    }
  }

  // 5. Login as demo seeker
  const seekerLogin = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'seeker@demo.com', password: 'demo1234' }),
  });
  const seekerJson = await seekerLogin.json().catch(() => ({}));
  const seekerCookie = getCookie(seekerLogin);

  if (seekerLogin.ok && seekerCookie) {
    pass('POST /api/login (seeker)', seekerJson.user?.email || 'ok');

    const stats = await req('/api/user/stats', { headers: { Cookie: seekerCookie } });
    if (stats.status === 200 && stats.json?.stats) {
      pass('GET /api/user/stats', `matchScore=${stats.json.stats.matchScore}`);
    } else {
      fail('GET /api/user/stats', stats.json?.error || stats.text);
    }

    const recs = await req('/api/recommendations/jobs', { headers: { Cookie: seekerCookie } });
    if (recs.status === 200 && Array.isArray(recs.json?.recommendations)) {
      const top = recs.json.recommendations[0]?.matchScore;
      pass('GET /api/recommendations/jobs', recs.json.recommendations.length ? `top=${top}%` : 'empty');
    } else {
      fail('GET /api/recommendations/jobs', recs.json?.error || recs.text);
    }

    const jobList = await req('/api/jobs?includeMatch=1', { headers: { Cookie: seekerCookie } });
    if (jobList.status === 200) {
      const withScore = jobList.json?.jobs?.filter((j) => j.matchScore > 0).length ?? 0;
      pass('GET /api/jobs?includeMatch=1', `${withScore} jobs with scores`);
    } else {
      fail('GET /api/jobs?includeMatch=1', jobList.json?.error || jobList.text);
    }
  } else {
    fail('POST /api/login (seeker)', seekerJson.error || 'no cookie — run setup:demo first');
  }

  // 6. Admin login + create job
  const adminLogin = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@demo.com', password: 'demo1234' }),
  });
  const adminCookie = getCookie(adminLogin);
  if (adminLogin.ok && adminCookie) {
    pass('POST /api/login (admin)');

    const adminCreate = await req('/api/admin/jobs', {
      method: 'POST',
      headers: { Cookie: adminCookie },
      body: JSON.stringify({
        title: `Admin Test ${Date.now()}`,
        description: 'Admin-created test job',
        location: 'Remote',
        jobType: 'full-time',
        experienceLevel: 'mid',
        companyName: 'Admin Co',
      }),
    });
    if (adminCreate.status === 201) pass('POST /api/admin/jobs (create)');
    else fail('POST /api/admin/jobs (create)', adminCreate.json?.error || adminCreate.json?.details || adminCreate.text);
  } else {
    fail('POST /api/login (admin)', 'demo admin not found');
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
