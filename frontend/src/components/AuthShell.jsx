import { Link } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import { getTheme } from '../config/storeThemes';

const FEATURE_LABELS = { expiry: 'Expiry alerts', scan: 'Barcode scan', reorder: 'Smart reorder' };

// Two-panel auth layout, coloured and worded for the chosen store category.
export default function AuthShell({ type, title, subtitle, children }) {
  const t = getTheme(type);
  const chips = [...t.features.map((f) => FEATURE_LABELS[f]).filter(Boolean), 'Demand forecasts', 'Audit log'];
  return (
    <div className="login-page">
      <div className="login-side">
        <div className="big-emoji">{t.emoji}</div>
        <h2>{t.label}</h2>
        <p>{t.tagline}. {t.blurb}</p>
        <div className="feat">{chips.map((c) => <span key={c}>{c}</span>)}</div>
      </div>
      <div className="login-main">
        <div className="login-card">
          <Link to="/" className="back-link"><ArrowLeft size={14} /> All store categories</Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <Package size={28} color="var(--accent)" />
            <h1>{title}</h1>
          </div>
          <p className="subtitle">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
