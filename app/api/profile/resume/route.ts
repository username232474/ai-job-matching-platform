export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

const sql = neon(process.env.DATABASE_URL!);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'resumes');

/**
 * POST /api/profile/resume
 * Accepts multipart/form-data with a PDF file field named "resume".
 * Saves to public/uploads/resumes/ and updates the user's resumeUrl.
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('resume') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided. Use field name "resume".' }, { status: 400 });
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are accepted' }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File size must not exceed 5 MB' }, { status: 400 });
    }

    // Ensure upload directory exists
    await mkdir(UPLOAD_DIR, { recursive: true });

    // Generate unique filename
    const ext = '.pdf';
    const filename = `${user.id}_${randomUUID()}${ext}`;
    const filePath = join(UPLOAD_DIR, filename);

    // Write file to disk
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const resumeUrl = `/uploads/resumes/${filename}`;

    // Update resumeUrl in job_seeker_profiles
    await sql`
      UPDATE job_seeker_profiles
      SET "resumeUrl" = ${resumeUrl}, "updatedAt" = NOW()
      WHERE "userId" = ${user.id}
    `;

    return NextResponse.json({ resumeUrl });
  } catch (error) {
    console.error('Resume upload error:', error);
    return NextResponse.json({ error: 'Failed to upload resume' }, { status: 500 });
  }
}
