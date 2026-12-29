const API_BASE =
  import.meta.env.VITE_API_URL || 'https://crossmeridian-4d-platform.onrender.com';

export async function fetchProperties() {
  const res = await fetch(`${API_BASE}/api/properties`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}
