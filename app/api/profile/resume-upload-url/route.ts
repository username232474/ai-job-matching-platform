export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

/**
 * GET /api/profile/resume-upload-url
 *
 * Stub that returns a mock presigned URL structure.
 * Replace with real S3/R2 presigned URL generation when cloud storage is configured.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Stub response — mirrors the shape of an S3 presigned POST
    return NextResponse.json({
      uploadUrl: '/api/profile/resume',
      method: 'POST',
      fields: {},
    });
  } catch (error) {
    console.error('Resume upload URL error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
