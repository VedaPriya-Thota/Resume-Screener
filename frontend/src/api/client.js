const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
const TOKEN_KEY = "resume_screener_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle(response) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.detail || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function signup({ email, password, name }) {
  const response = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  });
  return handle(response);
}

export async function login({ email, password }) {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handle(response);
}

export async function fetchMe() {
  const response = await fetch(`${API_BASE}/api/auth/me`, {
    headers: authHeaders(),
  });
  return handle(response);
}

export async function submitScreening({ resumeFile, jobDescription, jobTitle }) {
  const form = new FormData();
  form.append("resume", resumeFile);
  form.append("job_description", jobDescription);
  if (jobTitle) form.append("job_title", jobTitle);

  const response = await fetch(`${API_BASE}/api/screen`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  return handle(response);
}

export async function fetchScreenings() {
  const response = await fetch(`${API_BASE}/api/screenings`, {
    headers: authHeaders(),
  });
  return handle(response);
}

export async function fetchScreening(id) {
  const response = await fetch(`${API_BASE}/api/screenings/${id}`, {
    headers: authHeaders(),
  });
  return handle(response);
}
