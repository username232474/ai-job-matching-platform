import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const BASE = 'http://localhost:3000';

// Login as admin
const loginR = await fetch(BASE + '/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@demo.com', password: 'demo1234' }),
});
const setCookie = loginR.headers.get('set-cookie') || '';
console.log('Login status:', loginR.status);
console.log('Set-Cookie:', setCookie.substring(0, 200));

// Parse cookies
const cookies = setCookie.split(/,(?=\s*\w+=)/).map(c => c.split(';')[0].trim()).filter(Boolean).join('; ');
console.log('Parsed cookies:', cookies.substring(0, 100));

// Hit admin/users
const r = await fetch(BASE + '/api/admin/users', {
  headers: { Cookie: cookies }
});
const body = await r.json().catch(() => ({}));
console.log('\nadmin/users status:', r.status);
console.log('body:', JSON.stringify(body).substring(0, 300));
