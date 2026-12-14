import fallback from '../data/fallback.json';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options) {
  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const response = await fetch(`${API_BASE}/api/v1${path}`, {
    ...options,
    headers: { ...(options?.body && !isFormData ? { 'Content-Type': 'application/json' } : {}), ...options?.headers },
    signal: AbortSignal.timeout(6000),
  });
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body.error?.message || 'Request failed.');
    error.fields = body.error?.fields;
    throw error;
  }
  return body.data;
}

export async function loadPortfolio() {
  const resources = ['profile', 'sections', 'skills', 'experience', 'education', 'projects'];
  const results = await Promise.all(resources.map(async (resource) => {
    try {
      return await request(`/${resource}`);
    } catch {
      return fallback[resource];
    }
  }));
  return Object.fromEntries(resources.map((resource, index) => [resource, results[index]]));
}

export async function sendContact(values) {
  return request('/contact', { method: 'POST', body: JSON.stringify(values) });
}

export async function getCvUrl() {
  const result = await request('/cv');
  return result.url;
}

export async function getProject(slug) {
  return request(`/projects/${encodeURIComponent(slug)}`);
}

async function adminRequest(path, { csrfToken, ...options } = {}) {
  const headers = { ...options.headers };
  if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
  return request(`/admin${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
}

export function getAdminSession() {
  return adminRequest('/session');
}

export function loginAdmin(password) {
  return adminRequest('/login', { method: 'POST', body: JSON.stringify({ password }) });
}

export function logoutAdmin(csrfToken) {
  return adminRequest('/logout', { method: 'POST', csrfToken, body: JSON.stringify({}) });
}

export function loadAdminContent() {
  return adminRequest('/content');
}

export function saveAdminProfile(profile, csrfToken) {
  return adminRequest('/content/profile', { method: 'PUT', csrfToken, body: JSON.stringify(profile) });
}

export function saveAdminSections(sections, csrfToken) {
  return adminRequest('/sections', { method: 'PUT', csrfToken, body: JSON.stringify(sections) });
}

export function createAdminRecord(resource, record, csrfToken) {
  return adminRequest(`/content/${resource}`, { method: 'POST', csrfToken, body: JSON.stringify(record) });
}

export function updateAdminRecord(resource, id, record, csrfToken) {
  return adminRequest(`/content/${resource}/${encodeURIComponent(id)}`, {
    method: 'PATCH', csrfToken, body: JSON.stringify(record),
  });
}

export function deleteAdminRecord(resource, id, csrfToken) {
  return adminRequest(`/content/${resource}/${encodeURIComponent(id)}`, {
    method: 'DELETE', csrfToken, body: JSON.stringify({}),
  });
}

export function uploadAdminProjectImage(file, csrfToken) {
  const body = new FormData();
  body.append('image', file);
  return adminRequest('/project-images', { method: 'POST', csrfToken, body });
}

export function uploadAdminCv(file, csrfToken) {
  const body = new FormData();
  body.append('cv', file);
  return adminRequest('/cv', { method: 'POST', csrfToken, body });
}

export function updateAdminMessage(id, status, csrfToken) {
  return adminRequest(`/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH', csrfToken, body: JSON.stringify({ status }),
  });
}