const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials
  });
}

export function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: payload
  });
}

export function fetchHubs() {
  return apiRequest('/hubs');
}

export function updateHubStatus(hubId, isOperational, token) {
  return apiRequest(`/hubs/${hubId}`, {
    method: 'PATCH',
    body: { isOperational },
    token
  });
}

export function bookParcel(payload, token) {
  return apiRequest('/parcels', {
    method: 'POST',
    body: payload,
    token
  });
}

export function fetchMyParcels(token) {
  return apiRequest('/parcels/my', {
    token
  });
}

export function cancelParcel(parcelId, token) {
  return apiRequest(`/parcels/${parcelId}/cancel`, {
    method: 'PATCH',
    token
  });
}

export function updateParcelStatus(parcelId, status, token) {
  return apiRequest(`/parcels/${parcelId}/status`, {
    method: 'PATCH',
    body: { status },
    token
  });
}
