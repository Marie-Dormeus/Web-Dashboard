// lib/api/me.js
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

/**
 * Fetches the currently authenticated user's email and role.
 * Requires fetchWithAuth from AuthContext (so Authorization header is attached).
 * @param {Function} fetchWithAuth - function from AuthContext that works like fetch and attaches token + retries.
 * @returns {Promise<{ email: string, role: string }>}
 */
export async function getMe(fetchWithAuth) {
  if (!fetchWithAuth) {
    throw new Error('fetchWithAuth is required');
  }

  const res = await fetchWithAuth(`${API_BASE}/api/auth/verify`, {
    method: 'GET'
  });

  if (!res.ok) {
    // throw useful error so callers can handle (e.g. redirect to login)
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Failed to fetch /api/auth/verify — status ${res.status}`);
  }

  const data = await res.json();
  // data expected: { email, role }
  return data;
}
