const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

export function getToken() {
  return localStorage.getItem('splittrip_token');
}

export function setAuthSession(token, user) {
  localStorage.setItem('splittrip_token', token);
  localStorage.setItem('splittrip_user', JSON.stringify(user));
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('splittrip_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem('splittrip_token');
  localStorage.removeItem('splittrip_user');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Request failed (${res.status})`);
    }
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data.details) && data.details.length > 0
      ? data.details.map((d) => `${d.path}: ${d.message}`).join('; ')
      : '';
    throw new Error(detailMsg ? `${data.message} (${detailMsg})` : data.message || 'Request failed');
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),

  // Groups
  listGroups: () => request('/groups'),
  createGroup: (payload) => request('/groups', { method: 'POST', body: JSON.stringify(payload) }),
  getGroup: (groupId) => request(`/groups/${groupId}`),
  updateGroup: (groupId, payload) =>
    request(`/groups/${groupId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteGroup: (groupId) => request(`/groups/${groupId}`, { method: 'DELETE' }),
  addMember: (groupId, payload) =>
    request(`/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify(payload) }),
  removeMember: (groupId, userId) =>
    request(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),

  // Expenses
  listExpenses: (groupId, params = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/groups/${groupId}/expenses${suffix}`);
  },
  createExpense: (groupId, payload) =>
    request(`/groups/${groupId}/expenses`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteExpense: (groupId, expenseId) =>
    request(`/groups/${groupId}/expenses/${expenseId}`, { method: 'DELETE' }),
  exportExpensesCsv: async (groupId, groupName) => {
    const res = await request(`/groups/${groupId}/expenses/export/csv`, { rawResponse: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(groupName || 'group').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-expenses.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Balances & Settlements
  getBalances: (groupId) => request(`/groups/${groupId}/balances`),
  listSettlements: (groupId) => request(`/groups/${groupId}/settlements`),
  createSettlement: (groupId, payload) =>
    request(`/groups/${groupId}/settlements`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteSettlement: (groupId, settlementId) =>
    request(`/groups/${groupId}/settlements/${settlementId}`, { method: 'DELETE' }),
};
