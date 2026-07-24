import { useEffect, useState } from 'react';
import api from '../api/client';
import { ProfileDetails } from '../components/ReadableResult';

export default function ClientPortalView({ user, onLogout }) {
  const [profile, setProfile] = useState(user || null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/auth/me')
      .then((response) => setProfile(response.data || response))
      .catch((err) => setError(err.message || 'Unable to load client profile'));
  }, []);

  return (
    <main style={{ minHeight: '100vh', padding: 24, background: '#07090e', color: '#e2e8f0' }}>
      <div className="glass-panel" style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div>
            <h1 style={{ marginBottom: 8 }}>Client Portal</h1>
            <p style={{ color: '#94a3b8', marginTop: 0 }}>
              Client sign-in is supported through the same auth layer. This portal shows the logged-in account and will grow into read-only client workflows.
            </p>
          </div>
          <button className="btn-secondary" onClick={onLogout}>Log out</button>
        </div>

        {error && <p style={{ color: '#f87171' }}>{error}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 20 }}>
          <div className="glass-card" style={{ padding: 16 }}>
            <small style={{ color: '#94a3b8' }}>Name</small>
            <h3>{profile?.firstName} {profile?.lastName}</h3>
          </div>
          <div className="glass-card" style={{ padding: 16 }}>
            <small style={{ color: '#94a3b8' }}>Email</small>
            <h3>{profile?.email}</h3>
          </div>
          <div className="glass-card" style={{ padding: 16 }}>
            <small style={{ color: '#94a3b8' }}>Role</small>
            <h3>{profile?.role}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 20, marginTop: 20 }}>
          <h3>Account details</h3>
          <ProfileDetails profile={profile} />
        </div>

        <div className="glass-panel" style={{ padding: 20, marginTop: 20 }}>
          <h3>Next step</h3>
          <p style={{ color: '#94a3b8', marginBottom: 0 }}>
            If you want the portal to show client portfolios, holdings, and reports, the backend will need a dedicated read-only client API layer.
          </p>
        </div>
      </div>
    </main>
  );
}