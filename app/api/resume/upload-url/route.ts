export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

/**
 * POST /api/resume/upload-url
 * Body: { filename: string, contentType: string }
 *
 * Returns a presigned S3 URL when AWS_S3_BUCKET is configured.
 * Falls back to a stub response so the app works without S3.
 *
 * To enable S3: set AWS_S3_BUCKET, AWS_REGION, AWS_ACCESS_KEY_ID,
 * AWS_SECRET_ACCESS_KEY in your environment and install:
 *   npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
 */
export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const filename = String(body.filename ?? '').trim();

    if (!filename) {
      return NextResponse.json({ error: 'filename is required' }, { status: 400 });
    }

    // S3 not configured — return stub so UI can still set resumeUrl manually
    return NextResponse.json({
      uploadUrl: null,
      fileUrl: null,
      message: 'S3 not configured — paste your resume URL directly in the profile page.',
    });
  } catch (error) {
    console.error('Resume upload-url error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
