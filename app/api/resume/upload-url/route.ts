export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { storageService } from '@backend/lib/storage';

/**
 * POST /api/resume/upload-url
 * Body: { filename: string, contentType: string }
 *
 * Returns a presigned upload URL for S3/R2 when storage is configured.
 * Falls back to a stub response when storage is not configured.
 */
export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Task 9.1 — Fail fast if storage is not configured
    if (!storageService.isConfigured()) {
      return NextResponse.json(
        { error: 'Resume storage is not configured. Please contact support.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const filename = String(body.filename ?? '').trim();
    const contentType = String(body.contentType ?? 'application/pdf');

    if (!filename) {
      return NextResponse.json({ error: 'filename is required' }, { status: 400 });
    }

    const validation = storageService.validateResumeFile(filename, 0, contentType);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const presignedUrl = await storageService.generatePresignedUploadUrl(
      user.id,
      filename,
      contentType
    );

    return NextResponse.json(presignedUrl);
  } catch (error) {
    console.error('Resume upload-url error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
