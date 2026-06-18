/**
 * Lightweight S3-compatible upload (AWS S3 / Cloudflare R2) via fetch + SigV4.
 * Avoids bundling @aws-sdk in the Next.js app graph.
 */
import { createHash, createHmac } from 'crypto';

interface StorageConfig {
  bucket: string;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
}

export function getStorageConfig(): StorageConfig | null {
  const r2Bucket = process.env.R2_BUCKET?.trim();
  const r2Endpoint = process.env.R2_ENDPOINT?.trim();
  const r2Key = process.env.R2_ACCESS_KEY_ID?.trim();
  const r2Secret = process.env.R2_SECRET_ACCESS_KEY?.trim();

  if (r2Bucket && r2Endpoint && r2Key && r2Secret) {
    const base = r2Endpoint.replace(/\/$/, '');
    return {
      bucket: r2Bucket,
      region: 'auto',
      endpoint: base,
      accessKeyId: r2Key,
      secretAccessKey: r2Secret,
      publicBaseUrl: process.env.R2_PUBLIC_URL?.trim() || `${base}/${r2Bucket}`,
    };
  }

  const bucket = process.env.AWS_S3_BUCKET?.trim() || process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  if (bucket && accessKeyId && secretAccessKey) {
    const region = process.env.AWS_REGION?.trim() || process.env.S3_REGION?.trim() || 'us-east-1';
    return {
      bucket,
      region,
      endpoint: `https://${bucket}.s3.${region}.amazonaws.com`,
      accessKeyId,
      secretAccessKey,
      publicBaseUrl: `https://${bucket}.s3.${region}.amazonaws.com`,
    };
  }

  return null;
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function signRequest(
  method: string,
  url: URL,
  headers: Record<string, string>,
  payloadHash: string,
  config: StorageConfig
): Record<string, string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  headers['host'] = url.host;
  headers['x-amz-date'] = amzDate;
  headers['x-amz-content-sha256'] = payloadHash;

  const signedHeaderKeys = Object.keys(headers).sort();
  const signedHeaders = signedHeaderKeys.join(';');
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${headers[k]}\n`).join('');

  const canonicalRequest = [
    method,
    url.pathname,
    url.search.slice(1),
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${config.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, config.region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  headers['authorization'] =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return headers;
}

/** PUT object bytes to configured S3/R2 bucket. Returns public URL on success. */
export async function putObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<{ fileUrl: string; key: string } | null> {
  const config = getStorageConfig();
  if (!config) return null;

  const objectUrl = new URL(
    config.endpoint.includes('amazonaws.com')
      ? `/${key}`
      : `/${config.bucket}/${key}`,
    config.endpoint
  );

  const payloadHash = sha256(body);
  const headers = signRequest(
    'PUT',
    objectUrl,
    { 'content-type': contentType, 'content-length': String(body.length) },
    payloadHash,
    config
  );

  const res = await fetch(objectUrl.toString(), {
    method: 'PUT',
    headers,
    body: new Uint8Array(body),
  });

  if (!res.ok) {
    console.error('S3/R2 upload failed:', res.status, await res.text().catch(() => ''));
    return null;
  }

  const fileUrl = `${config.publicBaseUrl.replace(/\/$/, '')}/${key}`;
  return { fileUrl, key };
}
