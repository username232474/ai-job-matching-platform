export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { newId } from '@/lib/db/ids';

/**
 * POST /api/resume/upload-url
 * Body: { filename: string, contentType: string }
 *
 * If AWS_S3_BUCKET is configured, returns a presigned PUT URL.
 * Otherwise returns a mock/stub response so the app still works without S3.
 */
export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const filename = String(body.filename ?? '').trim();
    const contentType = String(body.contentType ?? 'application/octet-stream').trim();

    if (!filename) {
      return NextResponse.json({ error: 'filename is required' }, { status: 400 });
    }

    const bucket = process.env.AWS_S3_BUCKET;
    const region = process.env.AWS_REGION ?? 'us-east-1';

    if (bucket) {
      try {
        // Dynamic import so the build doesn't fail if the SDK isn't installed
        const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
        const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');

        const s3 = new S3Client({ region });
        const key = `resumes/${user.id}/${newId('res')}-${filename}`;

        const command = new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          ContentType: contentType,
        });

        const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
        const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

        return NextResponse.json({ uploadUrl, fileUrl });
      } catch (sdkErr) {
        console.warn('AWS SDK not available or presign failed, falling back to stub:', sdkErr);
      }
    }

    // Fallback: S3 not configured or SDK not installed
    return NextResponse.json({
      uploadUrl: null,
      fileUrl: null,
      message: 'S3 not configured — set resumeUrl manually',
    });
  } catch (error) {
    console.error('Resume upload-url error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
