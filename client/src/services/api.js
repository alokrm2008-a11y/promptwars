const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/+$/, '');

export function buildApiUrl(path) {
  return `${API_BASE_URL}${path}`;
}

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson(path, options = {}) {
  const url = buildApiUrl(path);
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
  } catch {
    throw new ApiError('Unable to reach the tutoring server. Please check your connection.', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error || `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }

  return data;
}

export function fetchHealth() {
  return requestJson('/api/health');
}

export function startTutorSession() {
  return requestJson('/api/tutor/sessions', { method: 'POST' });
}

export function getTutorSession(sessionId) {
  return requestJson(`/api/tutor/sessions/${encodeURIComponent(sessionId)}`);
}

export function submitTutorAnswer(sessionId, message) {
  return requestJson(`/api/tutor/sessions/${encodeURIComponent(sessionId)}/answer`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export function requestTutorSolution(sessionId) {
  return requestJson(`/api/tutor/sessions/${encodeURIComponent(sessionId)}/solution`, {
    method: 'POST',
  });
}

export function resetTutorSession(sessionId) {
  return requestJson(`/api/tutor/sessions/${encodeURIComponent(sessionId)}/reset`, {
    method: 'POST',
  });
}
