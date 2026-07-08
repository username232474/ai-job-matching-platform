import { fetchWithTimeout } from './api-client';

/**
 * fetchWithAuth wraps fetchWithTimeout to:
 *  - Always include cookies (credentials: 'include')
 *  - Detect a 401 with body.code === 'session_expired' and redirect the user
 *    to /login?reason=session_expired, preserving the current path so they can
 *    be returned here after re-authentication.
 */
export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetchWithTimeout(url, { ...options, credentials: 'include' });

  if (response.status === 401) {
    const body = await response.clone().json().catch(() => ({}));
    if (body.code === 'session_expired') {
      if (typeof window !== 'undefined') {
        localStorage.setItem('redirect_after_login', window.location.pathname);
        window.location.href = '/login?reason=session_expired';
      }
      throw new Error('Session expired');
    }
  }

  return response;
}
