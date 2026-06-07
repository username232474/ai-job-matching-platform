/**
 * Storage Service
 * Supports local fallback mode by default.
 * To enable S3/R2: set AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY,
 * plus AWS_S3_BUCKET / AWS_REGION for AWS S3 or R2_BUCKET / R2_ENDPOINT for Cloudflare R2.
 */

import { randomUUID } from 'crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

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

    const storageConfig = this.getStorageConfig();
    if (storageConfig) {
      try {
        const client = this.createS3Client(storageConfig);
        const command = new PutObjectCommand({
          Bucket: storageConfig.bucket,
          Key: key,
          ContentType: contentType,
        });

        const uploadUrl = await getSignedUrl(client, command, { expiresIn: 900 });
        return {
          uploadUrl,
          fileUrl: this.getPublicUrl(key),
          key,
          method: 'PUT',
        };
      } catch (error) {
        console.error('Failed to generate signed upload URL:', error);
      }
    }

    return {
      uploadUrl: null,
      fileUrl: null,
      key,
      method: 'PUT',
      message: 'Storage not configured — paste your resume URL directly in the profile page.',
    };
  }

  async uploadFile(
    userId: string,
    fileName: string,
    content: Buffer,
    contentType: string
  ): Promise<{ fileUrl: string; key: string } | null> {
    const fileExtension = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${fileExtension}`;
    const storageConfig = this.getStorageConfig();

    if (!storageConfig) {
      return null;
    }

    try {
      const client = this.createS3Client(storageConfig);
      const command = new PutObjectCommand({
        Bucket: storageConfig.bucket,
        Key: key,
        Body: content,
        ContentType: contentType,
      });

      await client.send(command);
      return {
        fileUrl: this.getPublicUrl(key),
        key,
      };
    } catch (error) {
      console.error('Failed to upload file to storage:', error);
      return null;
    }
  }

  private getStorageConfig() {
    const bucket = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET || process.env.R2_BUCKET;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY;
    const region = process.env.AWS_REGION || process.env.S3_REGION || process.env.R2_REGION || 'us-east-1';
    const endpoint = process.env.S3_ENDPOINT || process.env.R2_ENDPOINT;

    if (bucket && accessKeyId && secretAccessKey) {
      return { bucket, accessKeyId, secretAccessKey, region, endpoint };
    }

    return null;
  }

  private createS3Client(config: { bucket: string; accessKeyId: string; secretAccessKey: string; region: string; endpoint?: string }) {
    return new S3Client({
      region: config.region,
      endpoint: config.endpoint || undefined,
      forcePathStyle: !!config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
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
    const awsBucket = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET;
    const awsRegion = process.env.AWS_REGION || process.env.S3_REGION || 'us-east-1';
    const r2Bucket = process.env.R2_BUCKET;
    const r2Endpoint = process.env.R2_ENDPOINT;

    if (awsBucket) {
      if (process.env.S3_ENDPOINT) {
        return `${process.env.S3_ENDPOINT.replace(/\/$/, '')}/${awsBucket}/${key}`;
      }
      return `https://${awsBucket}.s3.${awsRegion}.amazonaws.com/${key}`;
    }

    if (r2Bucket && r2Endpoint) {
      return `${r2Endpoint.replace(/\/$/, '')}/${key}`;
    }

    return `/uploads/${key}`;
  }
}

export const storageService = new StorageService();
