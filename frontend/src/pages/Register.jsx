import { useState } from 'react';
import { useNavigate, useParams, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { STORE_THEMES } from '../config/storeThemes';
import useStoreTheme from '../hooks/useStoreTheme';
import AuthShell from '../components/AuthShell';

export default function Register() {
  const { type } = useParams();
  const valid = !!STORE_THEMES[type];
  useStoreTheme(valid ? type : null);
  const [form, setForm] = useState({ name: '', storeName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { selectStore } = useStore();
  const navigate = useNavigate();

  if (!valid) return <Navigate to="/" replace />;
  const t = STORE_THEMES[type];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await register({ ...form, storeType: type });
      selectStore(data.stores[0]);
      navigate('/app');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell type={type} title={`Open your ${t.label.toLowerCase()}`} subtitle="Create your store account">
      {error && (
        <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '0.75rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Your name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div className="form-group">
          <label>Store name</label>
          <input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} placeholder={t.label} />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
          {loading ? 'Creating...' : 'Create Account'}
        </button>
      </form>
      <p style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        Already have an account? <Link to={`/login/${type}`}>Sign in</Link>
      </p>
    </AuthShell>
  );
}
