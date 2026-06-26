export const emailTemplates = {
  welcome: (name: string) => ({
    subject: 'Welcome to AI Job Match!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4f46e5;">Welcome to AI Job Match, ${name}!</h1>
        <p>We're excited to help you find your dream job with AI-powered matching.</p>
        <h3>Getting Started:</h3>
        <ul>
          <li>Complete your profile with skills and experience</li>
          <li>Upload your resume for AI analysis</li>
          <li>Browse jobs matched to your skills</li>
          <li>Apply with one click</li>
        </ul>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/profile" style="background: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Complete Your Profile</a>
        <p style="margin-top: 20px; color: #666;">Best regards,<br/>The AI Job Match Team</p>
      </div>
    `,
  }),

  jobMatch: (jobTitle: string, company: string, matchScore: number) => ({
    subject: `New Job Match: ${jobTitle} at ${company}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4f46e5;">New Job Match! 🎯</h1>
        <p>We found a job that matches your skills!</p>
        <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h2 style="margin: 0 0 10px 0;">${jobTitle}</h2>
          <p style="margin: 5px 0;"><strong>Company:</strong> ${company}</p>
          <p style="margin: 5px 0;"><strong>Match Score:</strong> ${matchScore}%</p>
        </div>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/jobs" style="background: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Job</a>
      </div>
    `,
  }),

  applicationStatus: (jobTitle: string, status: string) => ({
    subject: `Application Status Update: ${jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4f46e5;">Application Status Updated</h1>
        <p>Your application for <strong>${jobTitle}</strong> has been <strong style="color: #4f46e5;">${status}</strong>.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/applications" style="background: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Applications</a>
      </div>
    `,
  }),

  weeklyDigest: (jobs: Array<{title: string; company: string; matchScore: number}>) => ({
    subject: 'Your Weekly Job Digest',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4f46e5;">Your Weekly Job Digest 📧</h1>
        <p>Here are your top job matches this week:</p>
        ${jobs.map(job => `
          <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 10px 0;">
            <h3 style="margin: 0 0 5px 0;">${job.title}</h3>
            <p style="margin: 5px 0;"><strong>${job.company}</strong></p>
            <p style="margin: 5px 0;">Match: ${job.matchScore}%</p>
          </div>
        `).join('')}
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/jobs" style="background: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View All Jobs</a>
      </div>
    `,
  }),
};

export function sendEmail(to: string, template: keyof typeof emailTemplates, data: any) {
  const templateFn: any = emailTemplates[template];
  const args = Array.isArray(data) ? data : [data];
  const { subject, html } = templateFn(...args);
  
  // This is a placeholder - integrate with actual email service (Resend, SendGrid, etc.)
  console.log(`Sending email to ${to}: ${subject}`);
  
  return { to, subject, html };
}
