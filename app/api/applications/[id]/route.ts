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

// GET - Get application details
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolved = await context.params;
    const applicationId = parseInt(resolved.id);
    
    const application = await sql`
      SELECT a.*, j.title as job_title, j.description, j.location, j.job_type,
             u.name as employer_name, u.email as employer_email,
             s.name as candidate_name, s.email as candidate_email
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN users u ON j.employer_id = u.id
      JOIN users s ON a.seeker_id = s.id
      WHERE a.id = ${applicationId}
    `;

    if (application.length === 0) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Check authorization
    if (user.role === 'job_seeker' && application[0].seeker_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role === 'employer' && application[0].employer_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ application: application[0] });
  } catch (error) {
    console.error('Get application error:', error);
    return NextResponse.json({ error: 'Failed to fetch application' }, { status: 500 });
  }
}

// PUT - Update application status (employer only)
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const resolved = await context.params;
    const applicationId = parseInt(resolved.id);
    const { status } = await request.json();

    const validStatuses = ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const result = await sql`
      UPDATE applications 
      SET status = ${status}, updated_at = NOW()
      WHERE id = ${applicationId}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Create notification for job seeker
    await sql`
      INSERT INTO notifications (user_id, title, message, type)
      SELECT 
        a.seeker_id,
        'Application Status Updated',
        'Your application status has been updated to ' || ${status},
        'application'
      FROM applications a
      WHERE a.id = ${applicationId}
    `;

    return NextResponse.json({ success: true, application: result[0] });
  } catch (error) {
    console.error('Update application error:', error);
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 });
  }
}

// DELETE - Withdraw application (job seeker only)
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'job_seeker') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolved = await context.params;
    const applicationId = parseInt(resolved.id);

    // Verify ownership
    const app = await sql`
      SELECT seeker_id FROM applications WHERE id = ${applicationId}
    `;
    
    if (app.length === 0 || app[0].seeker_id !== user.id) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    await sql`
      DELETE FROM applications WHERE id = ${applicationId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Withdraw application error:', error);
    return NextResponse.json({ error: 'Failed to withdraw application' }, { status: 500 });
  }
}
