/**
 * Storage Service
 * Supports local (stub) mode by default.
 * To enable S3/R2: install @aws-sdk/client-s3 + @aws-sdk/s3-request-presigner
 * and set STORAGE_PROVIDER=s3 with the relevant env vars.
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
  /**
   * Generate a presigned upload URL for resume files.
   * Returns a stub when S3/R2 is not configured.
   */
  async generatePresignedUploadUrl(
    userId: string,
    fileName: string,
    contentType: string
  ): Promise<PresignedUploadUrl> {
    const fileExtension = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${fileExtension}`;

    const provider = process.env.STORAGE_PROVIDER;
    const bucket = process.env.S3_BUCKET || process.env.R2_BUCKET;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID;

    if (provider && bucket && accessKeyId) {
      // S3/R2 configured — use node-fetch based presign to avoid Turbopack issues
      // For now return stub; swap in SDK when deploying to a Node environment
      console.warn('S3/R2 configured but SDK not bundled. Set resumeUrl manually.');
    }

    // Stub response — works for demo/graduation presentation
    return {
      uploadUrl: null,
      fileUrl: null,
      key,
      method: 'PUT',
      message: 'Storage not configured — paste your resume URL directly in the profile page.',
    };
  }

  /**
   * Validate resume file metadata before upload.
   */
  validateResumeFile(
    fileName: string,
    fileSize: number,
    contentType: string
  ): { valid: boolean; error?: string } {
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    if (fileSize > 0 && fileSize > MAX_FILE_SIZE) {
      return { valid: false, error: 'File size exceeds 5 MB limit' };
    }

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (contentType && !allowedTypes.includes(contentType)) {
      return { valid: false, error: 'Only PDF, DOC, and DOCX files are allowed' };
    }

    const ext = fileName.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'doc', 'docx'].includes(ext)) {
      return { valid: false, error: 'Invalid file extension' };
    }

    return { valid: true };
  }

  getPublicUrl(key: string): string {
    const bucket = process.env.S3_BUCKET;
    const region = process.env.S3_REGION || 'us-east-1';
    if (bucket) {
      return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
    }
    return `/uploads/${key}`;
  }
}

export const storageService = new StorageService();
