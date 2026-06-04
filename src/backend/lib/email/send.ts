import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM_EMAIL = process.env.FROM_EMAIL ?? 'noreply@aijobmatch.com';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export interface EmailResult {
  success: boolean;
  id?: string;
  error?: string;
}

async function send(to: string, subject: string, html: string): Promise<EmailResult> {
  if (!resend) {
    // Dev fallback: log to console
    console.log(`[EMAIL DEV] To: ${to} | Subject: ${subject}`);
    return { success: true };
  }

  try {
    const data = await resend.emails.send({ from: FROM_EMAIL, to, subject, html });
    return { success: true, id: data.data?.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[EMAIL ERROR]', message);
    return { success: false, error: message };
  }
}

// ─── Template helpers ────────────────────────────────────────────────────────

export async function sendWelcomeEmail(to: string, name: string): Promise<EmailResult> {
  return send(
    to,
    'Welcome to AI Job Match!',
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Welcome, ${name}!</h1>
      <p>We're excited to help you find your dream job with AI-powered matching.</p>
      <ul>
        <li>Complete your profile with skills and experience</li>
        <li>Upload your resume for AI analysis</li>
        <li>Receive personalized job recommendations</li>
      </ul>
      <a href="${APP_URL}/profile" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;margin-top:12px">Complete Your Profile</a>
    </div>`
  );
}

export async function sendEmailVerification(
  to: string,
  name: string,
  token: string
): Promise<EmailResult> {
  const verifyUrl = `${APP_URL}/verify-email?token=${token}`;
  return send(
    to,
    'Verify your email — AI Job Match',
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Verify your email</h1>
      <p>Hi ${name}, please click the button below to verify your email address.</p>
      <a href="${verifyUrl}" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;margin-top:12px">Verify Email</a>
      <p style="color:#999;font-size:12px;margin-top:24px">This link expires in 24 hours. If you didn't create an account, ignore this email.</p>
    </div>`
  );
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  token: string
): Promise<EmailResult> {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;
  return send(
    to,
    'Reset your password — AI Job Match',
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Reset your password</h1>
      <p>Hi ${name}, click below to reset your password. This link expires in 1 hour.</p>
      <a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;margin-top:12px">Reset Password</a>
      <p style="color:#999;font-size:12px;margin-top:24px">If you didn't request this, ignore this email.</p>
    </div>`
  );
}

export async function sendJobMatchEmail(
  to: string,
  name: string,
  jobTitle: string,
  company: string,
  matchScore: number,
  jobId: string
): Promise<EmailResult> {
  return send(
    to,
    `New Job Match: ${jobTitle} at ${company}`,
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">New Job Match 🎯</h1>
      <p>Hi ${name}, we found a job that matches your profile!</p>
      <div style="background:#f0fdf4;padding:16px;border-radius:8px;margin:16px 0">
        <h2 style="margin:0 0 8px">${jobTitle}</h2>
        <p style="margin:4px 0"><strong>Company:</strong> ${company}</p>
        <p style="margin:4px 0"><strong>Match Score:</strong> ${matchScore}%</p>
      </div>
      <a href="${APP_URL}/jobs/${jobId}" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block">View Job</a>
    </div>`
  );
}

export async function sendApplicationStatusEmail(
  to: string,
  name: string,
  jobTitle: string,
  status: string
): Promise<EmailResult> {
  const statusColor: Record<string, string> = {
    reviewed: '#f59e0b',
    shortlisted: '#10b981',
    rejected: '#ef4444',
    hired: '#10b981',
  };
  const color = statusColor[status] ?? '#2563eb';
  return send(
    to,
    `Application Update: ${jobTitle}`,
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Application Status Updated</h1>
      <p>Hi ${name}, your application for <strong>${jobTitle}</strong> has been updated.</p>
      <div style="background:#f5f5f5;padding:16px;border-radius:8px;margin:16px 0">
        <p style="font-size:20px;font-weight:700;color:${color};margin:0">Status: ${status.charAt(0).toUpperCase() + status.slice(1)}</p>
      </div>
      <a href="${APP_URL}/applications" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block">View Applications</a>
    </div>`
  );
}

export async function sendWeeklyDigestEmail(
  to: string,
  name: string,
  jobs: Array<{ id: string; title: string; company: string; matchScore: number }>
): Promise<EmailResult> {
  const jobHtml = jobs
    .slice(0, 5)
    .map(
      (j) => `
      <div style="background:#f5f5f5;padding:12px;border-radius:8px;margin:8px 0">
        <strong>${j.title}</strong> at ${j.company}
        <span style="float:right;background:#2563eb;color:#fff;padding:2px 8px;border-radius:4px;font-size:12px">${j.matchScore}% match</span>
      </div>`
    )
    .join('');

  return send(
    to,
    'Your Weekly Job Digest',
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Your Weekly Job Digest 📧</h1>
      <p>Hi ${name}, here are your top job matches this week:</p>
      ${jobHtml}
      <a href="${APP_URL}/jobs" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;margin-top:16px">View All Jobs</a>
    </div>`
  );
}

export async function sendAdminCreatedAccountEmail(
  to: string,
  name: string,
  tempPassword: string
): Promise<EmailResult> {
  return send(
    to,
    'Your employer account has been created — AI Job Match',
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#2563eb">Welcome to AI Job Match</h1>
      <p>Hi ${name}, an employer account has been created for you.</p>
      <div style="background:#fef9c3;padding:16px;border-radius:8px;margin:16px 0">
        <p><strong>Email:</strong> ${to}</p>
        <p><strong>Temporary Password:</strong> <code style="background:#e5e7eb;padding:2px 6px;border-radius:4px">${tempPassword}</code></p>
      </div>
      <p style="color:#ef4444;font-weight:600">You will be required to change your password on first login.</p>
      <a href="${APP_URL}/login" style="background:#2563eb;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;margin-top:12px">Login Now</a>
    </div>`
  );
}
