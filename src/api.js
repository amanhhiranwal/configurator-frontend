export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEY = 'auth.token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// AuthContext registers a callback so an expired/invalid token drops the user back to the login page.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

async function request(path, options = {}) {
  const token = tokenStore.get();
  const res = await fetch(`/api${path}`, {
    ...options,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const fresh = res.headers.get('X-Refreshed-Token');
  if (fresh && token && tokenStore.get() === token) tokenStore.set(fresh);

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/auth/login' && tokenStore.get() === token) {
    tokenStore.clear();
    onUnauthorized();
  }
  if (!res.ok) throw new ApiError(data.error || 'Request failed', res.status, data.details);
  return data;
}

export const auth = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => request('/auth/me'),
  changePassword: (current_password, new_password) =>
    request('/auth/change-password', { method: 'POST', body: { current_password, new_password } }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, new_password) =>
    request('/auth/reset-password', { method: 'POST', body: { token, new_password } }),
};

export const users = {
  list: () => request('/users'),
  types: () => request('/users/types'),
  create: (body) => request('/users', { method: 'POST', body }),
  update: (id, body) => request(`/users/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  sendReset: (id) => request(`/users/${id}/send-reset`, { method: 'POST' }),
};

export const configurator = {
  bootstrap: () => request('/configurator/bootstrap'),
  estimate: (state) => request('/configurator/estimate', { method: 'POST', body: { state } }),
  save: (state) => request('/configurator/configurations', { method: 'POST', body: { state } }),
  list: (archived) => request(`/configurator/configurations${archived ? '?archived=1' : ''}`),
  duplicate: (id) => request(`/configurator/configurations/${id}/duplicate`, { method: 'POST' }),
  archive: (id, archived) =>
    request(`/configurator/configurations/${id}/archive`, { method: 'PATCH', body: { archived } }),
  remove: (id) => request(`/configurator/configurations/${id}`, { method: 'DELETE' }),
  get: (id) => request(`/configurator/configurations/${id}`),
  createDraft: (state) => request('/configurator/drafts', { method: 'POST', body: { state } }),
  updateDraft: (id, state) => 
    request(`/configurator/drafts/${id}`, { method: 'PUT', body: { state } }),
  getDraft: (id) => request(`/configurator/drafts/${id}`),
  deleteDraft: (id) => request(`/configurator/drafts/${id}`, { method: 'DELETE' }),
  requotePreview: (id) => request(`/configurator/configurations/${id}/requote`),
  requote: (id) => request(`/configurator/configurations/${id}/requote`, { method: 'POST' }),
};

export async function uploadModuleImage(file) {
  const res = await fetch('/api/masters/modules/image', {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      Authorization: `Bearer ${tokenStore.get()}`,
    },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if(res.status === 401){
    tokenStore.clear();
    onUnauthorized();
  }
  if(!res.ok) throw new ApiError(data.error || 'Upload failed', res.status);
  return data.url;
} 


export const api = {
  meta: () => request('/masters'),
  list: (master) => request(`/masters/${master}`),
  listPage: (master, { search, sort, dir, page, pageSize }) => {
    const qs = new URLSearchParams({ page, pageSize });
    if (search) qs.set('search', search);
    if (sort) {
      qs.set('sort', sort);
      qs.set('dir', dir);
    }
    return request(`/masters/${master}?${qs}`);
  },
  create: (master, body) => request(`/masters/${master}`, { method: 'POST', body }),
  update: (master, id, body) => request(`/masters/${master}/${id}`, { method: 'PUT', body }),
  remove: (master, id) => request(`/masters/${master}/${id}`, { method: 'DELETE' }),
};

export const audit = {
  list: ({ page, pageSize, entityType, action, from, to }) => {
    const qs = new URLSearchParams({ page, pageSize });
    if (entityType) qs.set('entityType', entityType);
    if (action) qs.set('action', action);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return request(`/audit-logs?${qs}`);
  },
};

export const notifications = {
  list: () => request('/notifications'),
  markRead: (id) => request('/notifications/read', { method: 'POST', body: { id } }),
};

export const proposals = {
  list: () => request('/proposals'),
  create: (configurationId) =>
    request('/proposals', { method: 'POST', body: { configuration_id: configurationId } }),
};

export async function downloadProposalPdf({ id, reference }) {
  const res = await fetch(`/api/proposals/${id}/pdf`, {
    headers: { Authorization: `Bearer ${tokenStore.get()}` },
  });
  if (res.status === 401) {
    tokenStore.clear();
    onUnauthorized();
  }
  if (!res.ok) throw new ApiError('Could not download the proposal', res.status);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = `${reference}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const shares = {
  view: (token) => request(`/shared/${token}`),
  create: (id) => request(`/configurator/configurations/${id}/share`, { method: 'POST' }),
  revoke: (id) => request(`/configurator/configurations/${id}/share`, { method: 'DELETE'}),
};