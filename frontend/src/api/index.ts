const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options?.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return res.json();
}

export const api = {
  auth: {
    register: (username: string, password: string, displayName: string) =>
      request<{ token: string; user: { id: number; username: string; displayName: string } }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password, displayName }),
      }),
    login: (username: string, password: string) =>
      request<{ token: string; user: { id: number; username: string; displayName: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
  },

  ledgers: {
    list: () => request<any[]>('/ledgers'),
    create: (name: string) => request<any>('/ledgers', { method: 'POST', body: JSON.stringify({ name }) }),
    get: (id: number) => request<any>(`/ledgers/${id}`),
    invite: (id: number, username: string) =>
      request<{ message: string }>(`/ledgers/${id}/invite`, {
        method: 'POST',
        body: JSON.stringify({ username }),
      }),
  },

  categories: {
    list: () => request<any[]>('/categories'),
  },

  transactions: {
    list: (ledgerId: number, params?: { startDate?: string; endDate?: string; userId?: number }) => {
      const query = new URLSearchParams();
      if (params?.startDate) query.set('startDate', params.startDate);
      if (params?.endDate) query.set('endDate', params.endDate);
      if (params?.userId) query.set('userId', params.userId.toString());
      const qs = query.toString();
      return request<any[]>(`/ledgers/${ledgerId}/transactions${qs ? `?${qs}` : ''}`);
    },
    create: (ledgerId: number, data: { type: string; amount: number; categoryId: number; description?: string; date: string }) =>
      request<any>(`/ledgers/${ledgerId}/transactions`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: { type: string; amount: number; categoryId: number; description?: string; date: string }) =>
      request<any>(`/transactions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: number) => request<{ message: string }>(`/transactions/${id}`, { method: 'DELETE' }),
  },

  stats: {
    get: (ledgerId: number, params?: { startDate?: string; endDate?: string; userId?: number }) => {
      const query = new URLSearchParams();
      if (params?.startDate) query.set('startDate', params.startDate);
      if (params?.endDate) query.set('endDate', params.endDate);
      if (params?.userId) query.set('userId', params.userId.toString());
      const qs = query.toString();
      return request<any>(`/ledgers/${ledgerId}/stats${qs ? `?${qs}` : ''}`);
    },
  },
};
