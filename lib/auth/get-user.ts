import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      id: string | number;
      email: string;
      name: string;
      role: string;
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

export function requireRole(user: AuthUser | null, roles: string[]): AuthUser | null {
  if (!user) return null;
  const r = user.role.toUpperCase();
  const ok = roles.some((allowed) => {
    const a = allowed.toUpperCase();
    if (a === 'JOB_SEEKER') return r.includes('SEEKER');
    if (a === 'EMPLOYER') return r.includes('EMPLOYER');
    if (a === 'ADMIN') return r.includes('ADMIN');
    return r === a;
  });
  return ok ? user : null;
}
