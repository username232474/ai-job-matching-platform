import jwt from 'jsonwebtoken';

const ACCESS_SECRET = process.env.JWT_SECRET || 'your-access-secret-change-this';
// Separate secret for refresh tokens — falls back to ACCESS_SECRET if not set
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || ACCESS_SECRET;

export interface TokenPayload {
  id: string;
  email: string;
  name: string;
  role: string;
}

/** Issue a short-lived access token (15 min). */
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
}

/** Issue a long-lived refresh token (7 days). */
export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
}

/** Verify an access token. Returns the payload or null if invalid/expired. */
export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const payload = jwt.verify(token, ACCESS_SECRET) as TokenPayload & {
      iat?: number;
      exp?: number;
    };
    return {
      id: String(payload.id),
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

/** Verify a refresh token. Returns the payload or null if invalid/expired. */
export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    const payload = jwt.verify(token, REFRESH_SECRET) as TokenPayload & {
      iat?: number;
      exp?: number;
    };
    return {
      id: String(payload.id),
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
