import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronDown, ChevronRight, ArrowRight, LayoutGrid, Headphones, X, Plus, Camera, Trash2, Shield, LogOut } from 'lucide-react';
import { authAPI } from '../api/client';
import { STORE_THEMES, STORE_TYPES } from '../config/storeThemes';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import useStoreTheme from '../hooks/useStoreTheme';
import warehouse from '../assets/warehouse.jpg';
import grocery from '../assets/categories/grocery.png';
import bakery from '../assets/categories/bakery.png';
import electronics from '../assets/categories/electronics.png';
import pharmacy from '../assets/categories/pharmacy.png';
import clothing from '../assets/categories/clothing.png';
import hardware from '../assets/categories/hardware.png';
import stationery from '../assets/categories/stationery.png';
import restaurant from '../assets/categories/restaurant.png';
import other from '../assets/categories/other.png';
import './Categories.css';

// Card artwork + gradient colours for each category (slogans match the design).
const CARD_UI = {
  grocery:     { img: grocery,     slogan: 'Fresh Stock. Happy Customers.',  accent: '#22a45d', g: ['#ecf3f0', '#e1e7fa', '#eceefd'] },
  bakery:      { img: bakery,      slogan: 'Bake. Sell. Grow.',              accent: '#f4a261', g: ['#fdfafb', '#f0e9f6', '#edeaf9'] },
  electronics: { img: electronics, slogan: 'Powering Your Business.',        accent: '#5b7cf0', g: ['#b7c5fc', '#d0d6f8', '#d7dbf8'] },
  pharmacy:    { img: pharmacy,    slogan: 'Health. Care. Always.',          accent: '#7c6cf0', g: ['#d1cdfd', '#d6dafd', '#eaebfd'] },
  clothing:    { img: clothing,    slogan: 'Style. Stock. Sell.',            accent: '#ec6fc0', g: ['#fdebff', '#eee4fb', '#f0eefe'] },
  hardware:    { img: hardware,    slogan: 'Build. Equip. Manage.',          accent: '#4cbf6b', g: ['#dcefd8', '#dae4eb', '#e9eefb'] },
  stationery:  { img: stationery,  slogan: 'Write. Create. Organize.',       accent: '#4f86f0', g: ['#dbe5fe', '#dbe3fd', '#e9edfd'] },
  restaurant:  { img: restaurant,  slogan: 'Serve. Delight. Grow.',          accent: '#f4a261', g: ['#fffef9', '#f0e2e8', '#f0edf9'] },
  other:       { img: other,       slogan: 'Manage More. Grow More.',        accent: '#8b7cf0', g: ['#d6d2fd', '#d8ddfc', '#ebeefd'] },
};

// Shrink an uploaded photo so it fits comfortably in localStorage.
const resizeImage = (file, max = 480) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('read'));
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => reject(new Error('img'));
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

const ART_KEY = 'stockwise_card_photos';
const loadArt = () => { try { return JSON.parse(localStorage.getItem(ART_KEY)) || {}; } catch { return {}; } };

const CUSTOM_KEY = 'stockwise_custom_categories';
const loadCustom = () => { try { return JSON.parse(localStorage.getItem(CUSTOM_KEY)) || []; } catch { return []; } };

// Dialog opened from the "Other" card: creates a brand-new category card with its own login + products.
function CreateCategoryDialog({ onClose, onCreated }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ storeName: '', email: '', password: '', products: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState('');
  const pickPhoto = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Please choose an image file.');
    try { setPhoto(await resizeImage(f)); setError(''); } catch { setError('Could not read that image.'); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const list = form.products.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!list.length) return setError('Please enter at least one product.');
    setBusy(true);
    try {
      const storeName = form.storeName.trim();
      await authAPI.register({
        name: storeName, storeName, email: form.email.trim(), password: form.password,
        storeType: 'other', products: list,
      });
      onCreated({ id: String(Date.now()), name: storeName, email: form.email.trim().toLowerCase(), count: list.length, photo });
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Could not create the category');
    } finally { setBusy(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontWeight: 700 }}>Create your category</h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>A new card will be added to the category list</div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Store name *</label>
            <input value={form.storeName} onChange={set('storeName')} placeholder="e.g. Fresh Mart" required maxLength={40} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Login email *</label>
              <input type="email" value={form.email} onChange={set('email')} placeholder="you@store.com" required />
            </div>
            <div className="form-group">
              <label>Password *</label>
              <input type="password" value={form.password} onChange={set('password')} placeholder="min 6 characters" required minLength={6} />
            </div>
          </div>
          <div className="form-group">
            <label>Card photo <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(optional)</span></label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: 72, height: 72, borderRadius: 12, overflow: 'hidden', background: 'var(--bg-tertiary)', flex: 'none' }}>
                <img src={photo || other} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div>
                <input type="file" accept="image/*" onChange={pickPhoto} />
                {photo && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhoto('')}>Remove photo</button>}
              </div>
            </div>
          </div>
          <div className="form-group">
            <label>Products * <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(separate with commas or new lines)</span></label>
            <textarea rows={4} value={form.products} onChange={set('products')} placeholder="Carrot, Tomato, Milk, Bread" />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{list.length} product{list.length === 1 ? '' : 's'} added</div>
          </div>
          {error && <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '0.65rem', borderRadius: 8, fontSize: '0.85rem' }}>{error}</div>}
          <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Already created one? <a href="#signin" onClick={(e) => { e.preventDefault(); navigate('/login/other'); }}>Sign in here</a>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}><Plus size={16} /> {busy ? 'Creating...' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}

function LogoMark() {
  // Three stacked isometric cubes in teal
  const cube = (cx, cy, s, k) => {
    const w = 0.866 * s;
    return (
      <g key={k}>
        <polygon points={`${cx},${cy - s} ${cx + w},${cy - s / 2} ${cx},${cy} ${cx - w},${cy - s / 2}`} fill="#5eead4" />
        <polygon points={`${cx - w},${cy - s / 2} ${cx},${cy} ${cx},${cy + s} ${cx - w},${cy + s / 2}`} fill="#14b8a6" />
        <polygon points={`${cx + w},${cy - s / 2} ${cx},${cy} ${cx},${cy + s} ${cx + w},${cy + s / 2}`} fill="#0e8f93" />
      </g>
    );
  };
  return (
    <svg className="sw-logo-mark" viewBox="0 0 80 80" aria-hidden="true">
      {cube(40, 18, 15, 'a')}
      {cube(23, 46, 15, 'b')}
      {cube(57, 46, 15, 'c')}
    </svg>
  );
}

// Public landing page: pick what kind of store you run, then sign in to that store.
export default function Categories() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';
  const [adminDlg, setAdminDlg] = useState(false);
  const [adm, setAdm] = useState({ email: '', password: '' });
  const [admErr, setAdmErr] = useState('');
  const [admBusy, setAdmBusy] = useState(false);
  const adminLogin = async (e) => {
    e.preventDefault(); setAdmErr(''); setAdmBusy(true);
    try {
      const res = await login(adm.email.trim(), adm.password);
      if (res.user?.role !== 'admin') { logout(); setAdmErr('This account is not an admin.'); }
      else { setAdminDlg(false); setAdm({ email: '', password: '' }); }
    } catch (err) { setAdmErr(err.response?.data?.message || 'Could not sign in'); }
    finally { setAdmBusy(false); }
  };
  const { store } = useStore();
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState(loadCustom);
  const [dialog, setDialog] = useState(false);
  const [art, setArt] = useState(loadArt);       // photo overrides for built-in cards, by type
  const fileRef = useRef(null);
  const target = useRef(null);                   // { kind: 'type' | 'custom', id }
  const [confirmDel, setConfirmDel] = useState(null);
  const choosePhoto = (e, kind, id) => { e.preventDefault(); e.stopPropagation(); target.current = { kind, id }; fileRef.current?.click(); };
  const onFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    const t = target.current;
    if (!f || !t || !f.type.startsWith('image/')) return;
    let data;
    try { data = await resizeImage(f); } catch { return; }
    try {
      if (t.kind === 'type') {
        const next = { ...art, [t.id]: data };
        localStorage.setItem(ART_KEY, JSON.stringify(next)); setArt(next);
      } else {
        const next = custom.map((c) => (c.id === t.id ? { ...c, photo: data } : c));
        localStorage.setItem(CUSTOM_KEY, JSON.stringify(next)); setCustom(next);
      }
    } catch { /* storage full */ }
  };
  const resetPhoto = (e, type) => {
    e.preventDefault(); e.stopPropagation();
    const next = { ...art }; delete next[type];
    localStorage.setItem(ART_KEY, JSON.stringify(next)); setArt(next);
  };
  const deleteCustom = () => {
    if (!isAdmin) return setConfirmDel(null);
    const next = custom.filter((c) => c.id !== confirmDel.id);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next)); setCustom(next); setConfirmDel(null);
  };
  const [helpMsg, setHelpMsg] = useState(false);
  const [flash, setFlash] = useState(false);
  useStoreTheme(null);

  const showHelp = (e) => {
    e?.preventDefault();
    setHelpMsg(true); setFlash(true);
    document.querySelector('.sw-grid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setFlash(false), 2200);
    setTimeout(() => setHelpMsg(false), 4500);
  };
  const addCustom = (c) => {
    const next = [...custom, c];
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    setCustom(next); setDialog(false);
  };

  const types = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STORE_TYPES;
    return STORE_TYPES.filter((type) => {
      const t = STORE_THEMES[type];
      return [t.label, t.tagline, t.blurb, CARD_UI[type].slogan].join(' ').toLowerCase().includes(q);
    });
  }, [query]);

  if (isAuthenticated && store) return <Navigate to="/app" replace />;

  const initial = user?.name?.charAt(0)?.toUpperCase() || 'A';

  return (
    <div className="sw-shell">
      {/* ---------- Sidebar ---------- */}
      <aside className="sw-sidebar">
        <div className="sw-brand">
          <LogoMark />
          <div className="sw-brand-name">Stock<span>Wise</span></div>
          <div className="sw-brand-tag">Smarter Inventory.<br />Greater Growth.</div>
        </div>

        <nav className="sw-side-nav">
          <Link to="/" className="sw-side-item active"><LayoutGrid size={22} fill="currentColor" /> Categories</Link>
        </nav>

        <div className="sw-side-divider" />

        <a href="#help" onClick={showHelp} className="sw-side-item sw-side-help">
          <Headphones size={26} />
          <span>Help</span>
          <ChevronRight size={18} />
        </a>
        <svg className="sw-wave" viewBox="0 0 240 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="swWave" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#1d4ed8" stopOpacity=".9" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity=".15" />
            </linearGradient>
          </defs>
          <path d="M0 300 V190 C50 150 90 230 150 200 C200 175 225 120 240 95 V300 Z" fill="url(#swWave)" />
          <path d="M0 300 V230 C60 200 100 270 160 240 C205 218 228 180 240 160" fill="none" stroke="#38bdf8" strokeOpacity=".55" strokeWidth="1.5" />
        </svg>
      </aside>

      {/* ---------- Main ---------- */}
      <main className="sw-main">
        <div className="sw-bg" style={{ backgroundImage: `url(${warehouse})` }} aria-hidden="true" />

        <header className="sw-topbar">
          <div className="sw-pill sw-select-pill"><LayoutGrid size={20} fill="currentColor" /> Select a Category</div>
          <div className="sw-top-right">
            <label className="sw-pill sw-search">
              <Search size={20} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
              />
            </label>
            <button className="sw-bell" aria-label="Notifications"><Bell size={22} /><i /></button>
            {isAdmin ? (
              <button type="button" className="sw-pill" style={{ height: 46, padding: '0 1rem', cursor: 'pointer', fontWeight: 600 }} onClick={logout} title="Sign out of admin"><Shield size={17} /> Admin <LogOut size={16} /></button>
            ) : (
              <button type="button" className="sw-pill" style={{ height: 46, padding: '0 1rem', cursor: 'pointer', fontWeight: 600 }} onClick={() => setAdminDlg(true)}><Shield size={17} /> Admin</button>
            )}
            <div className="sw-user"><span className="sw-avatar">{initial}</span><ChevronDown size={16} /></div>
          </div>
        </header>

        <section className="sw-hero">
          <h1>Choose Your <span>Category</span></h1>
          <p>Manage your inventory with ease and efficiency</p>
          <div className="sw-underline" />
        </section>

        <section className={`sw-grid ${flash ? 'sw-flash' : ''}`}>
          {types.map((type) => {
            const t = STORE_THEMES[type];
            const ui = CARD_UI[type];
            const style = { '--accent': ui.accent, '--g1': ui.g[0], '--g2': ui.g[1], '--g3': ui.g[2] };
            const inner = (
              <>
                <img className={`sw-card-img ${art[type] ? 'sw-card-photo' : ''}`} src={art[type] || ui.img} alt="" loading="lazy" />
                <div className="sw-card-text">
                  <h3>{t.label}</h3>
                  <p>{type === 'other' ? 'Create your own category' : ui.slogan}</p>
                </div>
                {type !== 'other' && (
                  <span className="sw-card-tools">
                    <span role="button" tabIndex={0} title="Change photo" onClick={(e) => choosePhoto(e, 'type', type)}><Camera size={15} /></span>
                    {art[type] && <span role="button" tabIndex={0} title="Use default photo" onClick={(e) => resetPhoto(e, type)}><X size={15} /></span>}
                  </span>
                )}
                <span className="sw-card-go">{type === 'other' ? <Plus size={22} strokeWidth={2.6} /> : <ChevronRight size={22} strokeWidth={2.6} />}</span>
              </>
            );
            return type === 'other' ? (
              <button key={type} type="button" className="sw-card" style={style} onClick={() => setDialog(true)} aria-label="Create a new category">{inner}</button>
            ) : (
              <Link key={type} to={`/login/${type}`} className="sw-card" style={style} aria-label={`${t.label} – sign in`}>{inner}</Link>
            );
          })}
          {custom.filter((c) => !query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase())).map((c) => (
            <Link
              key={c.id}
              to={`/login/other?c=${c.id}`}
              className="sw-card"
              style={{ '--accent': CARD_UI.other.accent, '--g1': CARD_UI.other.g[0], '--g2': CARD_UI.other.g[1], '--g3': CARD_UI.other.g[2] }}
              aria-label={`${c.name} – sign in`}
            >
              <img className={`sw-card-img ${c.photo ? 'sw-card-photo' : ''}`} src={c.photo || CARD_UI.other.img} alt="" loading="lazy" />
              <div className="sw-card-text"><h3>{c.name}</h3><p>{c.count} products</p></div>
              <span className="sw-card-tools">
                <span role="button" tabIndex={0} title="Change photo" onClick={(e) => choosePhoto(e, 'custom', c.id)}><Camera size={15} /></span>
                {isAdmin && <span role="button" tabIndex={0} title="Delete card (admin only)" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmDel(c); }}><Trash2 size={15} /></span>}
              </span>
              <span className="sw-card-go"><ChevronRight size={22} strokeWidth={2.6} /></span>
            </Link>
          ))}
          {types.length === 0 && custom.length === 0 && <div className="sw-empty">No categories match “{query}”. Try “Other” for a flexible setup.</div>}
        </section>

        <section className="sw-help">
          <span className="sw-help-icon"><Headphones size={30} /></span>
          <div className="sw-help-text">
            <strong>Need Help?</strong>
            <span>Our support team is always here to assist you.</span>
          </div>
          <a href="#help" onClick={showHelp} className="sw-help-btn">Get Help <ArrowRight size={18} /></a>
        </section>
      </main>

      {helpMsg && <div className="sw-toast" role="status"><Headphones size={20} /> Please select a category to get started</div>}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 style={{ fontWeight: 700 }}>Delete “{confirmDel.name}”?</h3></div>
            <div className="modal-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              This removes the card from this page. Its login and stock data are not erased.
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button type="button" className="btn btn-primary" style={{ background: 'var(--danger)' }} onClick={deleteCustom}>Delete</button>
            </div>
          </div>
        </div>
      )}
      {adminDlg && (
        <div className="modal-overlay" onClick={() => setAdminDlg(false)}>
          <form className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()} onSubmit={adminLogin}>
            <div className="modal-header"><h3 style={{ fontWeight: 700 }}>Admin sign in</h3></div>
            <div className="modal-body">
              <div className="form-group"><label>Email</label><input type="email" value={adm.email} onChange={(e) => setAdm({ ...adm, email: e.target.value })} required autoFocus /></div>
              <div className="form-group"><label>Password</label><input type="password" value={adm.password} onChange={(e) => setAdm({ ...adm, password: e.target.value })} required /></div>
              {admErr && <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '0.65rem', borderRadius: 8, fontSize: '0.85rem' }}>{admErr}</div>}
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Only admins can delete category cards.</div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setAdminDlg(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={admBusy}>{admBusy ? 'Signing in...' : 'Sign in'}</button>
            </div>
          </form>
        </div>
      )}
      {dialog && <CreateCategoryDialog onClose={() => setDialog(false)} onCreated={addCustom} />}
    </div>
  );
}
