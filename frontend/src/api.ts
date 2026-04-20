const BASE = (import.meta.env.VITE_API_BASE as string | undefined) || '/api';

function getToken(): string | null {
  return localStorage.getItem('nc_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export const api = {
  // Auth
  register: (email: string, password: string) =>
    request<{ token: string; email: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; email: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  // Account
  getAccount: () =>
    request<{
      id: number;
      email: string;
      hasApiKey: boolean;
      createdAt: string;
    }>('/account'),

  saveApiKey: (apiKey: string) =>
    request<{ success: boolean }>('/account/api-key', {
      method: 'PATCH',
      body: JSON.stringify({ apiKey }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean }>('/account/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // Notes
  getNotes: (date?: string) => {
    const qs = date ? `?date=${date}` : '';
    return request<import('./types').Note[]>(`/notes${qs}`);
  },

  getNoteDates: () => request<string[]>('/notes/dates'),

  addNote: (date: string, time: string, description: string) =>
    request<import('./types').Note>('/notes', {
      method: 'POST',
      body: JSON.stringify({ date, time, description }),
    }),

  updateNote: (id: number, fields: { time?: string; description?: string }) =>
    request<import('./types').Note>(`/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(fields),
    }),

  deleteNote: (id: number) =>
    request<{ success: boolean }>(`/notes/${id}`, { method: 'DELETE' }),

  // Enhance
  enhance: (notes: string, settings: import('./types').Settings) =>
    request<import('./types').InvoiceResponse>('/enhance', {
      method: 'POST',
      body: JSON.stringify({ notes, settings }),
    }),
};
