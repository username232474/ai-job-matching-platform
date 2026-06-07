/**
 * Automated page/API test — runs after `npm run dev` is up.
 * Tests every page's backing API with the right auth role.
 */
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const BASE = 'http://localhost:3000';

async function post(url, body, cookies='') {
  const r = await fetch(BASE+url, { method:'POST', headers:{'Content-Type':'application/json', ...(cookies?{Cookie:cookies}:{})}, body:JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(()=>({})), cookie: r.headers.get('set-cookie')||'' };
}

async function get(url, cookies='') {
  const r = await fetch(BASE+url, { headers: cookies ? {Cookie:cookies} : {} });
  return { status: r.status, data: await r.json().catch(()=>({})) };
}

function parseCookies(setCookie) {
  // set-cookie returns multiple headers — split on httponly/secure boundaries
  const cookies = [];
  // Each cookie is name=value; attributes...
  // We only need auth_token and refresh_token values
  const parts = setCookie.split(/,(?=\s*\w+=)/);
  for (const part of parts) {
    const nameValue = part.trim().split(';')[0].trim();
    if (nameValue) cookies.push(nameValue);
  }
  return cookies.join('; ');
}

let pass=0, fail=0;
function check(label, status, data, expectedStatus=200) {
  const ok = status === expectedStatus;
  const keys = typeof data === 'object' ? Object.keys(data).join(',') : '';
  const hasError = data?.error;
  if (ok && !hasError) { console.log(`  ✅ ${label} -> ${status} [${keys}]`); pass++; }
  else { console.log(`  ❌ ${label} -> ${status} | ${data?.error || JSON.stringify(data).slice(0,80)}`); fail++; }
}

// ── LOGIN ──────────────────────────────────────────────────────────────────
console.log('\n🔐 AUTH FLOW');
let seekerLogin = await post('/api/login', {email:'seeker@demo.com', password:'demo1234'});
check('POST /api/login (seeker)', seekerLogin.status, seekerLogin.data);
const seekerCookies = parseCookies(seekerLogin.cookie);

let empLogin = await post('/api/login', {email:'employer@demo.com', password:'demo1234'});
check('POST /api/login (employer)', empLogin.status, empLogin.data);
const empCookies = parseCookies(empLogin.cookie);

let adminLogin = await post('/api/login', {email:'admin@demo.com', password:'demo1234'});
check('POST /api/login (admin)', adminLogin.status, adminLogin.data);
const adminCookies = parseCookies(adminLogin.cookie);

let badLogin = await post('/api/login', {email:'seeker@demo.com', password:'wrong'});
check('POST /api/login (bad pw - expect 401)', badLogin.status, {success:true}, 401);

let me = await get('/api/auth/me', seekerCookies);
check('GET /api/auth/me (authed)', me.status, me.data);

let meUnauth = await get('/api/auth/me');
check('GET /api/auth/me (unauth)', meUnauth.status, meUnauth.data, 401);

// ── SEEKER PAGES ───────────────────────────────────────────────────────────
console.log('\n👤 SEEKER PAGES');
const seekerTests = [
  ['/api/profile',              'GET profile'],
  ['/api/skills',               'GET skills'],
  ['/api/experience',           'GET experience'],
  ['/api/education',            'GET education'],
  ['/api/applications/my',      'GET my applications'],
  ['/api/saved-jobs',           'GET saved jobs'],
  ['/api/notifications',        'GET notifications'],
  ['/api/saved-searches',       'GET saved searches'],
  ['/api/user/stats',           'GET user stats'],
  ['/api/recommendations/jobs', 'GET job recommendations'],
  ['/api/recommendations/trending', 'GET trending'],
  ['/api/career-intelligence',  'GET career intelligence'],
  ['/api/onboarding',           'GET onboarding state'],
  ['/api/matching/skill-gap?jobId=1',   'GET skill gap (with jobId)'],
];
for (const [url, label] of seekerTests) {
  const r = await get(url, seekerCookies);
  check(label, r.status, r.data);
}

// ── JOB ENDPOINTS ──────────────────────────────────────────────────────────
console.log('\n💼 JOBS');
const jobsR = await get('/api/jobs');
check('GET /api/jobs (public)', jobsR.status, jobsR.data);
const firstJobId = jobsR.data?.jobs?.[0]?.id;
if (firstJobId) {
  const jobR = await get(`/api/jobs?id=${firstJobId}`);
  check(`GET /api/jobs?id=${firstJobId}`, jobR.status, jobR.data);
  
  const scoreR = await get(`/api/matching/score?jobId=${firstJobId}`, seekerCookies);
  check('GET /api/matching/score', scoreR.status, scoreR.data);
  
  const gapR = await get(`/api/matching/skill-gap?jobId=${firstJobId}`, seekerCookies);
  check('GET /api/matching/skill-gap', gapR.status, gapR.data);
}

const searchR = await get('/api/jobs?search=React');
check('GET /api/jobs?search=React', searchR.status, searchR.data);

// ── EMPLOYER PAGES ─────────────────────────────────────────────────────────
console.log('\n🏢 EMPLOYER PAGES');
const empTests = [
  ['/api/jobs/my',                  'GET employer jobs'],
  ['/api/employer/analytics',       'GET employer analytics'],
  ['/api/employer/candidates',      'GET employer candidates'],
  ['/api/employer/recommendations', 'GET employer recommendations'],
  ['/api/employer/talent-pool',     'GET talent pool'],
  ['/api/employer/dashboard',       'GET employer dashboard'],
];
for (const [url, label] of empTests) {
  const r = await get(url, empCookies);
  check(label, r.status, r.data);
}

// ── ADMIN PAGES ────────────────────────────────────────────────────────────
console.log('\n🔧 ADMIN PAGES');
const adminTests = [
  ['/api/admin/users',       'GET admin users'],
  ['/api/admin/jobs',        'GET admin jobs'],
  ['/api/admin/audit',       'GET audit logs'],
  ['/api/admin/health',      'GET health'],
  ['/api/admin/monitoring',  'GET monitoring'],
  ['/api/admin/stats',       'GET admin stats'],
  ['/api/admin/metrics',     'GET admin metrics'],
];
for (const [url, label] of adminTests) {
  const r = await get(url, adminCookies);
  check(label, r.status, r.data);
}

// ── SEARCH ─────────────────────────────────────────────────────────────────
console.log('\n🔍 SEARCH');
const searchTests = [
  ['/api/search/semantic?q=react developer', 'GET semantic search',    seekerCookies],
  ['/api/jobs/autocomplete?q=React',         'GET autocomplete',       seekerCookies],
  ['/api/search/analytics',                  'GET search analytics',   adminCookies],
  ['/api/market-insights/trending-skills',   'GET market insights',    seekerCookies],
];
for (const [url, label, cookies] of searchTests) {
  const r = await get(url, cookies);
  check(label, r.status, r.data);
}

// ── SUMMARY ────────────────────────────────────────────────────────────────
console.log(`\n${'='.repeat(50)}`);
console.log(`Results: ${pass} passed, ${fail} failed`);
if (fail === 0) console.log('🎉 ALL TESTS PASSED — platform is fully functional!');
else console.log('⚠️  Some endpoints need attention (see ❌ above)');
