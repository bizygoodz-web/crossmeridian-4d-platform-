import { useEffect, useState } from 'react';
import { fetchProperties } from './api';

export default function App() {
  const [properties, setProperties] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProperties()
      .then((data) => {
        setProperties(Array.isArray(data) ? data : []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
      <h1>Crossmeridian 4D Platform</h1>
      {loading && <p>Loading properties...</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {!loading && !error && (
        <ul>
          {properties.length === 0 ? (
            <li>Connected to API, but no properties were returned.</li>
          ) : (
            properties.map((p) => (
              <li key={p.id || p.slug || p.name}>
                <strong>{p.name || p.title || 'Property'}</strong>
                {p.slug ? ` (${p.slug})` : ''}
              </li>
            ))
          )}
        </ul>
      )}
    </main>
  );
}
