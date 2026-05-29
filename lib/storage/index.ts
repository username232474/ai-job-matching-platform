/**
 * SaaS-Ready Storage Service
 * Supports AWS S3 and Cloudflare R2 with presigned URLs
 */

import { randomUUID } from 'crypto';

export interface StorageConfig {
  provider: 's3' | 'r2' | 'local';
  bucket?: string;
  region?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpoint?: string; // For R2
}

export interface PresignedUploadUrl {
  uploadUrl: string;
  fileUrl: string;
  key: string;
  method: string;
  fields?: Record<string, string>;
}

class StorageService {
  private config: StorageConfig;

  constructor() {
    this.config = {
      provider: (process.env.STORAGE_PROVIDER as 's3' | 'r2' | 'local') || 'local',
      bucket: process.env.S3_BUCKET || process.env.R2_BUCKET,
      region: process.env.S3_REGION || 'us-east-1',
      accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY,
      endpoint: process.env.R2_ENDPOINT,
    };
  }

  /**
   * Generate a presigned upload URL for resume files
   */
  async generatePresignedUploadUrl(
    userId: string,
    fileName: string,
    contentType: string
  ): Promise<PresignedUploadUrl> {
    const fileExtension = fileName.split('.').pop() || 'pdf';
    const key = `resumes/${userId}/${randomUUID()}.${fileExtension}`;

    // For local development, return a mock URL
    if (this.config.provider === 'local' || !this.config.accessKeyId) {
      return {
        uploadUrl: '/api/profile/resume',
        fileUrl: `/uploads/${key}`,
        key,
        method: 'POST',
        fields: {},
      };
    }

    // For R2 or S3, generate presigned URL
    if (this.config.provider === 'r2' || this.config.provider === 's3') {
      try {
        // Dynamically import AWS SDK only when needed
        const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
        const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');

        const s3Config: any = {
          credentials: {
            accessKeyId: this.config.accessKeyId!,
            secretAccessKey: this.config.secretAccessKey!,
          },
          region: this.config.region,
        };

        // Add endpoint for R2
        if (this.config.provider === 'r2' && this.config.endpoint) {
          s3Config.endpoint = this.config.endpoint;
        }

        const client = new S3Client(s3Config);
        const command = new PutObjectCommand({
          Bucket: this.config.bucket,
          Key: key,
          ContentType: contentType,
        });

        const uploadUrl = await getSignedUrl(client, command, {
          expiresIn: 3600, // 1 hour
        });

        const fileUrl = `${this.config.endpoint || `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com`}/${key}`;

        return {
          uploadUrl,
          fileUrl,
          key,
          method: 'PUT',
          fields: {},
        };
      } catch (error) {
        console.error('Failed to generate presigned URL:', error);
        // Fallback to local
        return {
          uploadUrl: '/api/profile/resume',
          fileUrl: `/uploads/${key}`,
          key,
          method: 'POST',
          fields: {},
        };
      }
    }

    throw new Error('Unsupported storage provider');
  }

  /**
   * Validate file upload
   */
  validateResumeFile(fileName: string, fileSize: number, contentType: string): {
    valid: boolean;
    error?: string;
  } {
    // Check file size (max 5MB)
    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    if (fileSize > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: 'File size exceeds 5MB limit',
      };
    }

    // Check file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(contentType)) {
      return {
        valid: false,
        error: 'Only PDF, DOC, and DOCX files are allowed',
      };
    }

    // Check file extension
    const allowedExtensions = ['pdf', 'doc', 'docx'];
    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      return {
        valid: false,
        error: 'Invalid file extension',
      };
    }

    return { valid: true };
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(key: string): Promise<void> {
    if (this.config.provider === 'local') {
      // For local storage, files would be deleted from the filesystem
      // This is a placeholder for local file deletion
      console.log(`Would delete local file: ${key}`);
      return;
    }

    if (this.config.provider === 'r2' || this.config.provider === 's3') {
      try {
        const { S3Client, DeleteObjectCommand } = await import('@aws-sdk/client-s3');

        const s3Config: any = {
          credentials: {
            accessKeyId: this.config.accessKeyId!,
            secretAccessKey: this.config.secretAccessKey!,
          },
          region: this.config.region,
        };

        if (this.config.provider === 'r2' && this.config.endpoint) {
          s3Config.endpoint = this.config.endpoint;
        }

        const client = new S3Client(s3Config);
        await client.send(
          new DeleteObjectCommand({
            Bucket: this.config.bucket,
            Key: key,
          })
        );
      } catch (error) {
        console.error('Failed to delete file:', error);
        throw error;
      }
    }
  }

  /**
   * Get public URL for a file
   */
  getPublicUrl(key: string): string {
    if (this.config.provider === 'local') {
      return `/uploads/${key}`;
    }

    if (this.config.provider === 'r2' && this.config.endpoint) {
      return `${this.config.endpoint}/${this.config.bucket}/${key}`;
    }

    if (this.config.provider === 's3') {
      return `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}`;
    }

    return `/uploads/${key}`;
  }
}

// Export singleton instance
export const storageService = new StorageService();
