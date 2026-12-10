import { useState } from 'react';
import { useNavigate, useParams, useSearchParams, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { STORE_THEMES } from '../config/storeThemes';
import useStoreTheme from '../hooks/useStoreTheme';
import AuthShell from '../components/AuthShell';

export default function Login() {
  const { type } = useParams();
  const valid = !!STORE_THEMES[type];
  useStoreTheme(valid ? type : null);
  const [params] = useSearchParams();
  let custom = null;
  try { custom = (JSON.parse(localStorage.getItem('stockwise_custom_categories')) || []).find((c) => c.id === params.get('c')); } catch { /* ignore */ }
  const [email, setEmail] = useState(custom ? custom.email : `${type}@stockwise.com`);
  const [password, setPassword] = useState(custom ? '' : `${type}123`);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, logout } = useAuth();
  const { selectStore } = useStore();
  const navigate = useNavigate();

  if (!valid) return <Navigate to="/" replace />;
  const t = STORE_THEMES[type];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password, type);
      if (data.stores.length === 1) {
        selectStore(data.stores[0]);
        navigate('/app');
      } else {
        navigate(`/stores?type=${type}`);
      }
    } catch (err) {
      logout();
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell type={type} title={custom ? `${custom.name} login` : `${t.label} login`} subtitle={`Sign in to manage your ${t.items.toLowerCase()}`}>
      {error && (
        <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '0.75rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <div style={{ marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        {!custom && <p>Demo: {type}@stockwise.com / {type}123</p>}
        <p style={{ marginTop: '0.75rem' }}>
          New {t.label.toLowerCase()}? <Link to={`/register/${type}`}>Create an account</Link>
        </p>
      </div>
    </AuthShell>
  );
}
