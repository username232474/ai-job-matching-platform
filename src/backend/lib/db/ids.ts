import { randomUUID } from 'crypto';

/** Prisma-style text IDs for Neon schema */
export function newId(prefix = ''): string {
  const base = randomUUID().replace(/-/g, '').slice(0, 24);
  return prefix ? `${prefix}_${base}` : base;
}

export function normalizeRole(role: string): string {
  return role.toLowerCase().replace(/_/g, '_');
}

export function isJobSeeker(role: string): boolean {
  return role.toUpperCase().includes('SEEKER');
}

export function isEmployer(role: string): boolean {
  return role.toUpperCase().includes('EMPLOYER');
}

export function isAdmin(role: string): boolean {
  return role.toUpperCase().includes('ADMIN');
}
