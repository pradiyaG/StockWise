import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { ArrowRight, LogOut, Plus } from 'lucide-react';
import { storesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { STORE_THEMES, getTheme } from '../config/storeThemes';
import useStoreTheme from '../hooks/useStoreTheme';

// Only shown when an account has more than one store (branch) of the same category.
export default function StoreSelect() {
  const [params] = useSearchParams();
  const type = params.get('type');
  const valid = !!STORE_THEMES[type];
  useStoreTheme(valid ? type : null);
  const { user, logout } = useAuth();
  const { selectStore, clearStore } = useStore();
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!valid) return;
    clearStore();
    storesAPI.list(type).then((r) => setStores(r.data.data)).finally(() => setLoading(false));
    // eslint-disable-next-line
  }, [type]);

  if (!valid) return <Navigate to="/" replace />;
  const t = getTheme(type);

  const open = (s) => { selectStore(s); navigate('/app'); };
  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await storesAPI.create({ type, name: name.trim() || undefined });
      open(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create branch');
    }
  };
  const leave = () => { logout(); navigate('/'); };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div className="store-page">
      <div className="store-head">
        <div>
          <h1>{t.emoji} Welcome, {user?.name?.split(' ')[0]}</h1>
          <p>Choose which {t.label.toLowerCase()} to open</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={leave}><LogOut size={16} /> Logout</button>
      </div>
      <div className="store-grid">
        {stores.map((s) => (
          <button key={s._id} className="store-tile" onClick={() => open(s)}>
            <div className="store-icon" style={{ fontSize: '1.6rem' }}>{t.emoji}</div>
            <div className="store-name">{s.name}</div>
            <div className="store-type">{t.label}</div>
            <div className="store-stats">
              <span>{s.stats.total} {t.items.toLowerCase()}</span>
              <span className="badge badge-warning">{s.stats.low} low</span>
              <span className="badge badge-danger">{s.stats.out} out</span>
            </div>
            <ArrowRight size={18} className="store-arrow" />
          </button>
        ))}
        {!adding && (
          <button className="store-tile store-new" onClick={() => setAdding(true)}>
            <div className="store-icon"><Plus size={26} /></div>
            <div className="store-name">Add another branch</div>
          </button>
        )}
      </div>
      {adding && (
        <form onSubmit={create} className="card" style={{ maxWidth: 420, marginTop: '1.5rem' }}>
          <div className="form-group">
            <label>Branch name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.label} />
          </div>
          {error && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" type="submit">Create & open</button>
            <button className="btn btn-secondary" type="button" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
