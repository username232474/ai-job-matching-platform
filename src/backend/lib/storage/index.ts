/**
 * Storage Service — local disk fallback + S3/R2 when configured.
 */

import { randomUUID } from 'crypto';
import { getStorageConfig, putObject } from './s3-upload';

export interface PresignedUploadUrl {
  uploadUrl: string | null;
  fileUrl: string | null;
  key: string;
  method: string;
  message?: string;
}

class StorageService {
  isConfigured(): boolean {
    return getStorageConfig() !== null;
  }

  async generatePresignedUploadUrl(
    userId: string,
    fileName: string,
    _contentType: string
  ): Promise<PresignedUploadUrl> {
    const ext = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${ext}`;

    if (!this.isConfigured()) {
      return {
        uploadUrl: null,
        fileUrl: null,
        key,
        method: 'POST',
        message:
          'Cloud storage not configured — upload via POST /api/profile/resume (multipart form, field "resume").',
      };
    }

    // Direct server upload path; client should POST file to /api/profile/resume
    return {
      uploadUrl: null,
      fileUrl: null,
      key,
      method: 'POST',
      message: 'Upload resume via POST /api/profile/resume — file will be stored in S3/R2.',
    };
  }

  async uploadFile(
    userId: string,
    fileName: string,
    content: Buffer,
    contentType: string
  ): Promise<{ fileUrl: string; key: string } | null> {
    const ext = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${ext}`;
    return putObject(key, content, contentType);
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
    const config = getStorageConfig();
    if (config) {
      return `${config.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    }
    return `/uploads/${key}`;
  }
}

export const storageService = new StorageService();
export default storageService;
