import nodemailer from 'nodemailer';

// Gmail SMTP transport — requires GMAIL_USER and GMAIL_APP_PASSWORD env vars
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER ?? '',
    pass: process.env.GMAIL_APP_PASSWORD ?? '',
  },
});

const FROM_EMAIL = `TalentIQ <${process.env.GMAIL_USER ?? 'noreply@talentiq.app'}>`;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const BRAND = 'TalentIQ';
const BRAND_COLOR = '#0369a1';

// ─── Base layout ─────────────────────────────────────────────────────────────

function layout(content: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff">
      <div style="background:linear-gradient(135deg,#0369a1,#0284c7);padding:24px 32px;border-radius:8px 8px 0 0">
        <h1 style="color:white;margin:0;font-size:24px;font-weight:800">${BRAND}</h1>
        <p style="color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px">AI Employment Intelligence</p>
      </div>
      <div style="padding:32px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px">
        ${content}
      </div>
      <p style="text-align:center;color:#94a3b8;font-size:12px;margin-top:16px">
        © ${new Date().getFullYear()} ${BRAND} · <a href="${APP_URL}" style="color:#94a3b8">talentiq.app</a>
      </p>
    </div>
  `;
}

export interface EmailResult {
  success: boolean;
  id?: string;
  error?: string;
}

async function send(to: string, subject: string, html: string): Promise<EmailResult> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    console.log(`[EMAIL - NOT CONFIGURED] To: ${to} | Subject: ${subject}`);
    return { success: false, error: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured' };
  }

  try {
    const info = await transporter.sendMail({ from: FROM_EMAIL, to, subject, html });
    return { success: true, id: info.messageId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[EMAIL ERROR]', message);
    // Log failure to email_failures table for admin visibility (fire-and-forget)
    try {
      const { sql } = await import('@backend/lib/db/client');
      await sql`INSERT INTO email_failures (recipient, subject, error_message) VALUES (${to}, ${subject}, ${message})`;
    } catch { /* never block on logging failure */ }
    return { success: false, error: message };
  }
}

// ─── Template helpers ────────────────────────────────────────────────────────

export async function sendWelcomeEmail(to: string, name: string): Promise<EmailResult> {
  return send(
    to,
    `Welcome to ${BRAND}!`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Welcome, ${name}! 🎉</h2>
      <p style="color:#475569">We're excited to help you find your next opportunity with AI-powered job matching.</p>
      <ul style="color:#475569;padding-left:20px">
        <li>Complete your profile with skills and experience</li>
        <li>Upload your resume for AI analysis</li>
        <li>Receive personalized job recommendations</li>
      </ul>
      <a href="${APP_URL}/profile" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;font-weight:600">Complete Your Profile →</a>
    `)
  );
}

export async function sendEmailVerification(to: string, name: string, token: string): Promise<EmailResult> {
  const verifyUrl = `${APP_URL}/verify-email?token=${token}`;
  return send(
    to,
    `Verify your email — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Verify your email address</h2>
      <p style="color:#475569">Hi ${name}, please click the button below to verify your email and activate your account.</p>
      <a href="${verifyUrl}" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;font-weight:600">Verify Email →</a>
      <p style="color:#94a3b8;font-size:12px;margin-top:24px">This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.</p>
    `)
  );
}

export async function sendPasswordResetEmail(to: string, name: string, token: string): Promise<EmailResult> {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;
  return send(
    to,
    `Reset your password — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Reset your password</h2>
      <p style="color:#475569">Hi ${name}, we received a request to reset your password.</p>
      <p style="color:#475569">Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>
      <a href="${resetUrl}" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;font-weight:600">Reset Password →</a>
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:12px;margin-top:24px">
        <p style="color:#991b1b;margin:0;font-size:13px">⚠️ If you didn't request this, ignore this email. Your password won't change.</p>
      </div>
    `)
  );
}

export async function sendJobMatchEmail(to: string, name: string, jobTitle: string, company: string, matchScore: number, jobId: string): Promise<EmailResult> {
  return send(
    to,
    `New match: ${jobTitle} at ${company} — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">New Job Match 🎯</h2>
      <p style="color:#475569">Hi ${name}, we found a new job that matches your profile!</p>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:16px;border-radius:8px;margin:16px 0">
        <h3 style="margin:0 0 4px;color:#0f172a">${jobTitle}</h3>
        <p style="margin:4px 0;color:#475569"><strong>Company:</strong> ${company}</p>
        <p style="margin:4px 0;color:#475569"><strong>Match Score:</strong> <span style="color:#16a34a;font-weight:700">${matchScore}%</span></p>
      </div>
      <a href="${APP_URL}/jobs/${jobId}" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;font-weight:600">View Job →</a>
    `)
  );
}

export async function sendApplicationStatusEmail(to: string, name: string, jobTitle: string, status: string): Promise<EmailResult> {
  const statusColor: Record<string, string> = { reviewed: '#d97706', shortlisted: '#16a34a', rejected: '#dc2626', hired: '#16a34a' };
  const color = statusColor[status] ?? BRAND_COLOR;
  return send(
    to,
    `Application update: ${jobTitle} — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Application Status Updated</h2>
      <p style="color:#475569">Hi ${name}, your application for <strong>${jobTitle}</strong> has been updated.</p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:16px;border-radius:8px;margin:16px 0">
        <p style="font-size:20px;font-weight:700;color:${color};margin:0">Status: ${status.charAt(0).toUpperCase() + status.slice(1)}</p>
      </div>
      <a href="${APP_URL}/applications" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;font-weight:600">View Applications →</a>
    `)
  );
}

export async function sendWeeklyDigestEmail(to: string, name: string, jobs: Array<{ id: string; title: string; company: string; matchScore: number }>): Promise<EmailResult> {
  const jobHtml = jobs.slice(0, 5).map((j) =>
    `<div style="border:1px solid #e2e8f0;border-radius:6px;padding:12px;margin:8px 0;display:flex;justify-content:space-between;align-items:center">
      <div><strong style="color:#0f172a">${j.title}</strong><br><span style="color:#64748b;font-size:13px">${j.company}</span></div>
      <span style="background:${BRAND_COLOR};color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700">${j.matchScore}%</span>
    </div>`
  ).join('');
  return send(
    to,
    `Your weekly job digest — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Your Weekly Job Digest 📧</h2>
      <p style="color:#475569">Hi ${name}, here are your top job matches this week:</p>
      ${jobHtml}
      <a href="${APP_URL}/jobs" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;font-weight:600">View All Jobs →</a>
    `)
  );
}

export async function sendAdminCreatedAccountEmail(to: string, name: string, tempPassword: string): Promise<EmailResult> {
  return send(
    to,
    `Your employer account is ready — ${BRAND}`,
    layout(`
      <h2 style="color:#0f172a;margin:0 0 8px">Welcome to ${BRAND}</h2>
      <p style="color:#475569">Hi ${name}, your employer account has been created by our team.</p>
      <div style="background:#fefce8;border:1px solid #fde68a;padding:16px;border-radius:8px;margin:16px 0">
        <p style="margin:4px 0;color:#0f172a"><strong>Email:</strong> ${to}</p>
        <p style="margin:4px 0;color:#0f172a"><strong>Temporary Password:</strong> <code style="background:#e5e7eb;padding:2px 8px;border-radius:4px;font-family:monospace">${tempPassword}</code></p>
      </div>
      <p style="color:#dc2626;font-weight:600;font-size:13px">You will be required to change your password on first login.</p>
      <a href="${APP_URL}/login" style="background:${BRAND_COLOR};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:8px;font-weight:600">Login Now →</a>
    `)
  );
}
