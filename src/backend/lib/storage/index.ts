/**
 * Storage Service — stub implementation.
 *
 * AWS SDK is intentionally NOT imported here to avoid Turbopack bundling issues
 * with corrupted @smithy binary files.
 *
 * To enable real S3/R2 uploads, implement a server-side presign endpoint that
 * uses the AWS SDK in a standalone Node.js worker, not in the Next.js bundle.
 */

import { randomUUID } from 'crypto';

export interface PresignedUploadUrl {
  uploadUrl: string | null;
  fileUrl: string | null;
  key: string;
  method: string;
  message?: string;
}

class StorageService {
  async generatePresignedUploadUrl(
    userId: string,
    fileName: string,
    _contentType: string
  ): Promise<PresignedUploadUrl> {
    const ext = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${ext}`;
    return {
      uploadUrl: null,
      fileUrl: null,
      key,
      method: 'PUT',
      message: 'Storage not configured — paste your resume URL directly in the profile page.',
    };
  }

  async uploadFile(
    _userId: string,
    _fileName: string,
    _content: Buffer,
    _contentType: string
  ): Promise<{ fileUrl: string; key: string } | null> {
    return null;
  }

  validateResumeFile(
    fileName: string,
    fileSize: number,
    contentType: string
  ): { valid: boolean; error?: string } {
    const MAX = 5 * 1024 * 1024;
    if (fileSize > 0 && fileSize > MAX) {
      return { valid: false, error: 'File size exceeds 5 MB limit' };
    }
    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (contentType && !allowed.includes(contentType)) {
      return { valid: false, error: 'Only PDF, DOC, and DOCX files are allowed' };
    }
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'doc', 'docx'].includes(ext)) {
      return { valid: false, error: 'Invalid file extension' };
    }
    return { valid: true };
  }

  getPublicUrl(key: string): string {
    const bucket = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET;
    const region = process.env.AWS_REGION || process.env.S3_REGION || 'us-east-1';
    if (bucket) {
      return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
    }
    return `/uploads/${key}`;
  }
}

export const storageService = new StorageService();
export default storageService;
