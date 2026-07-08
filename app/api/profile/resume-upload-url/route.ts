export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { storageService } from '@backend/lib/storage';

/**
 * GET /api/profile/resume-upload-url?fileName=resume.pdf&contentType=application/pdf
 *
 * Generates a presigned upload URL for resume files.
 * Supports S3, R2, and local storage fallback.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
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

    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('fileName') || 'resume.pdf';
    const contentType = searchParams.get('contentType') || 'application/pdf';

    // Validate file type before generating URL
    const validation = storageService.validateResumeFile(fileName, 0, contentType);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Generate presigned upload URL
    const presignedUrl = await storageService.generatePresignedUploadUrl(
      user.id,
      fileName,
      contentType
    );

    return NextResponse.json(presignedUrl);
  } catch (error) {
    console.error('Resume upload URL error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
