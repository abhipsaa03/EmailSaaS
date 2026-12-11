import type { Email } from '@/stores/emailStore';

/** In dev, empty base uses Vite proxy (/api → backend). Set VITE_API_URL for a full URL override. */
function getApiBase(): string {
  const explicit = import.meta.env.VITE_API_URL as string | undefined;
  if (explicit != null && String(explicit).trim() !== '') {
    return String(explicit).replace(/\/$/, '');
  }
  if (import.meta.env.DEV) return '';
  return 'http://localhost:5000';
}

const API_BASE = getApiBase();

async function request(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  const url = `${API_BASE}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      'Cannot reach the API. Start the backend on http://localhost:5000 (e.g. cd backend && npm run dev), or run npm run dev from the project root.'
    );
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `Request failed: ${res.status}`);
  }
  const text = await res.text();
  if (!text) return {} as Record<string, unknown>;
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {} as Record<string, unknown>;
  }
}

export const api = {
  auth: {
    login: (email: string, password: string) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (name: string, email: string, password: string) => request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  },
  emails: {
    list: () => request('/api/emails') as Promise<{ emails: Email[] }>,
    send: (data: { to: string; subject: string; body: string }) =>
      request('/api/emails', { method: 'POST', body: JSON.stringify(data) }) as Promise<{ email: Email }>,
    delete: (id: string) => request(`/api/emails/${id}`, { method: 'DELETE' }),
  },
  chat: {
    send: (message: string, context?: string) =>
      request('/api/chat', { method: 'POST', body: JSON.stringify({ message, context }) }) as Promise<{
        reply: string;
      }>,
  },
  mail: {
    google: {
      status: () =>
        request('/api/mail/google/status') as Promise<{
          configured: boolean;
          connected: boolean;
          googleMailAddress: string | null;
        }>,
      authUrl: () => request('/api/mail/google/auth-url') as Promise<{ url: string }>,
      disconnect: () => request('/api/mail/google/disconnect', { method: 'POST' }),
      messages: (folder: string) =>
        request(`/api/mail/google/messages?folder=${encodeURIComponent(folder)}`) as Promise<{
          connected: boolean;
          emails: Email[];
        }>,
      getMessage: (gmailId: string, folder: string) =>
        request(
          `/api/mail/google/messages/${encodeURIComponent(gmailId)}?folder=${encodeURIComponent(folder)}`
        ) as Promise<{ email: Email }>,
      send: (data: { to: string; subject: string; body: string }) =>
        request('/api/mail/google/send', { method: 'POST', body: JSON.stringify(data) }) as Promise<{ ok: boolean }>,
      trash: (gmailId: string) =>
        request(`/api/mail/google/messages/${encodeURIComponent(gmailId)}/trash`, { method: 'POST' }),
    },
  },
};
