import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ArrowLeftRight, AlertTriangle, ClipboardCheck,
  BarChart3, Settings, LogOut, Moon, Sun, Bot, ScanBarcode, Repeat, Timer, Bell, GitBranch, FileDown
} from 'lucide-react';
import { useStore, STORE_ICONS } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useState, useEffect } from 'react';
import { analyticsAPI } from '../api/client';
import { getArt } from '../config/categoryArt';
import Assistant from './Assistant';
import { getTheme } from '../config/storeThemes';
import useStoreTheme from '../hooks/useStoreTheme';

// Menu is built per store category: wording and optional features come from config/storeThemes.js
const buildNav = (theme) => {
  const has = (f) => theme.features.includes(f);
  return [
    { to: '/app', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/app/products', icon: Package, label: theme.items },
    { to: '/app/transactions', icon: ArrowLeftRight, label: 'Stock Movements' },
    { to: '/app/transfers', icon: GitBranch, label: 'Branch Transfers' },
    { to: '/app/reports', icon: FileDown, label: 'Reports' },
    ...(has('expiry') ? [{ to: '/app/products?status=expiring', icon: Timer, label: 'Expiry Watch', query: true }] : []),
    { to: '/app/approvals', icon: ClipboardCheck, label: 'Approvals' },
    ...(has('reorder') ? [{ to: '/app/reorder', icon: AlertTriangle, label: 'Reorder Insights' }] : []),
    { to: '/app/analytics', icon: BarChart3, label: 'Analytics' },
    ...(has('scan') ? [{ to: '/app/scan', icon: ScanBarcode, label: 'Barcode Scan' }] : []),
    { to: '/app/audit', icon: Settings, label: 'Audit Logs' },
  ];
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { store, clearStore } = useStore();
  useStoreTheme(store?.type);
  const storeTheme = getTheme(store?.type);
  const navItems = buildNav(storeTheme);
  const StoreIcon = STORE_ICONS[store?.type] || STORE_ICONS.other;
  const navigate = useNavigate();
  const [showAssistant, setShowAssistant] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    analyticsAPI.alerts({ resolved: 'false' }).then((r) => setAlertCount(r.data.data?.length || 0)).catch(() => {});
  }, [store?._id]);

  const handleLogout = () => {
    logout();
    clearStore();
    navigate('/');
  };

  return (
    <div className="shell">
      <div className="shell-card">
        <header className="shell-head">
          <img className="shell-art" src={getArt(store?.type)} alt="" />
          <div className="shell-title">
            <h1>{store?.name}</h1>
            <p>{storeTheme.tagline}</p>
          </div>
          <div className="shell-actions">
            <button className="icon-btn" onClick={() => navigate(`/stores?type=${store?.type}`)} title="Switch branch"><StoreIcon size={18} /><Repeat size={12} /></button>
            <button className="icon-btn" onClick={() => setShowAssistant(true)} title="AI Assistant"><Bot size={19} /></button>
            <button className="icon-btn" onClick={() => navigate('/app/reorder')} title="Alerts">
              <Bell size={19} />{alertCount > 0 && <i className="dot">{alertCount > 9 ? '9+' : alertCount}</i>}
            </button>
            <button className="icon-btn" onClick={toggleTheme} title="Toggle theme">{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
            <div className="avatar" title={`${user?.name} · ${storeTheme.label} owner`}>{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
            <button className="icon-btn" onClick={handleLogout} title="Logout"><LogOut size={18} /></button>
          </div>
        </header>

        <nav className="shell-tabs">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => {
                const onExpiry = window.location.search.includes('status=expiring');
                const active = item.query ? isActive && onExpiry : item.to === '/app/products' ? isActive && !onExpiry : isActive;
                return `shell-tab ${active ? 'active' : ''}`;
              }}
            >
              <item.icon size={16} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <main className="shell-body">
        <Outlet />
      </main>

      {showAssistant && <Assistant onClose={() => setShowAssistant(false)} />}
    </div>
  );
}
