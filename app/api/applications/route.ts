import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

// GET - Get user's applications
export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role === 'job_seeker') {
      const applications = await sql`
        SELECT a.*, j.title as job_title, j.location, j.job_type, u.name as employer_name
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        JOIN users u ON j.employer_id = u.id
        WHERE a.seeker_id = ${user.id}
        ORDER BY a.applied_at DESC
      `;
      return NextResponse.json({ applications });
    } 
    else if (user.role === 'employer') {
      const applications = await sql`
        SELECT a.*, j.title as job_title, u.name as candidate_name, u.email as candidate_email
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        JOIN users u ON a.seeker_id = u.id
        WHERE j.employer_id = ${user.id}
        ORDER BY a.applied_at DESC
      `;
      return NextResponse.json({ applications });
    }

    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  } catch (error) {
    console.error('Get applications error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}

// POST - Apply to job
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'job_seeker') {
      return NextResponse.json({ error: 'Unauthorized - Job seekers only' }, { status: 401 });
    }

    const { jobId, coverLetter } = await request.json();

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    // Check if already applied
    const existing = await sql`
      SELECT id FROM applications WHERE job_id = ${jobId} AND seeker_id = ${user.id}
    `;

    if (existing.length > 0) {
      return NextResponse.json({ error: 'Already applied to this job' }, { status: 400 });
    }

    // Calculate match score
    const jobSkills = await sql`
      SELECT s.name FROM job_skills js JOIN skills s ON js.skill_id = s.id WHERE js.job_id = ${jobId}
    `;
    
    const userSkills = await sql`
      SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ${user.id}
    `;

    const jobSkillNames = jobSkills.map(s => s.name);
    const userSkillNames = userSkills.map(s => s.name);
    
    const matchedSkills = jobSkillNames.filter(skill => 
      userSkillNames.some(us => us.toLowerCase() === skill.toLowerCase())
    );
    
    const matchScore = jobSkillNames.length > 0 
      ? (matchedSkills.length / jobSkillNames.length) * 100 
      : 0;

    const result = await sql`
      INSERT INTO applications (job_id, seeker_id, cover_letter, match_score, status)
      VALUES (${jobId}, ${user.id}, ${coverLetter || null}, ${Math.round(matchScore)}, 'applied')
      RETURNING *
    `;

    // Create notification for employer
    await sql`
      INSERT INTO notifications (user_id, title, message, type)
      SELECT 
        j.employer_id,
        'New Application',
        ${user.name} || ' applied to ' || j.title,
        'application'
      FROM jobs j
      WHERE j.id = ${jobId}
    `;

    return NextResponse.json({ success: true, application: result[0] });
  } catch (error) {
    console.error('Apply error:', error);
    return NextResponse.json({ error: 'Failed to apply' }, { status: 500 });
  }
}
