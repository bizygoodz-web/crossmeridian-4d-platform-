const API_BASE =
  import.meta.env.VITE_API_URL || 'https://crossmeridian-4d-platform.onrender.com';


async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json();
}

export function fetchProperties() {
  return request('/api/properties');
}

export function fetchProperty4D(slug) {
  return request(`/api/properties/${encodeURIComponent(slug)}/4d`);
}

export function fetchUnitViewpoints(unitId) {
  return request(`/api/units/${encodeURIComponent(unitId)}/viewpoints`);
}

export function submitTourRequest(payload) {
  return request('/api/tour-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
