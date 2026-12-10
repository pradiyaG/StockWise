import { useEffect, useState } from 'react';
import { Package, AlertTriangle, TrendingDown, ClipboardCheck, DollarSign, Activity, Timer } from 'lucide-react';
import { analyticsAPI, productsAPI, transactionsAPI } from '../api/client';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar, CartesianGrid } from 'recharts';
import ProductThumb from '../components/ProductThumb';
import { Link } from 'react-router-dom';
import { useStore, PERISHABLE } from '../context/StoreContext';
import { getTheme } from '../config/storeThemes';

function HealthBadge({ score }) {
  const color = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--danger)';
  const bg = score >= 80 ? 'var(--success-soft)' : score >= 60 ? 'var(--warning-soft)' : 'var(--danger-soft)';
  return (
    <div className="health-ring" style={{ background: bg, color, border: `3px solid ${color}` }}>
      {score}
    </div>
  );
}

export default function Dashboard() {
  const { store } = useStore();
  const theme = getTheme(store?.type);
  const [stats, setStats] = useState(null);
  const [reorder, setReorder] = useState([]);
  const [stockouts, setStockouts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [moves, setMoves] = useState([]);

  useEffect(() => {
    Promise.all([
      analyticsAPI.dashboard(),
      analyticsAPI.reorder(),
      analyticsAPI.stockouts(14),
      analyticsAPI.alerts({ resolved: 'false' }),
      productsAPI.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })),
      transactionsAPI.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })),
    ])
      .then(([d, r, s, a, pr, tr]) => {
        setProducts(pr.data.data || []);
        setMoves(tr.data.data || []);
        setStats(d.data.data);
        setReorder(r.data.data.slice(0, 5));
        setStockouts(s.data.data.slice(0, 5));
        setAlerts(a.data.data.slice(0, 5));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const cards = [
    { label: `Total ${theme.items}`, value: stats?.totalProducts ?? 0, icon: Package, color: 'var(--accent)' },
    { label: 'Low Stock', value: stats?.lowStockCount ?? 0, icon: AlertTriangle, color: 'var(--warning)' },
    { label: 'Out of Stock', value: stats?.outOfStockCount ?? 0, icon: TrendingDown, color: 'var(--danger)' },
    ...(PERISHABLE.includes(store?.type) ? [{ label: 'Expiring in 7 days', value: stats?.expiringCount ?? 0, icon: Timer, color: 'var(--warning)' }] : []),
    { label: 'Pending Approvals', value: stats?.pendingApprovals ?? 0, icon: ClipboardCheck, color: 'var(--info)' },
    { label: 'Inventory Value', value: `$${Number(stats?.inventoryValue || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: DollarSign, color: 'var(--success)' },
    { label: 'Open Alerts', value: stats?.openAlerts ?? 0, icon: Activity, color: 'var(--accent)' },
  ];

  const PALETTE = ['#7c6cf0', '#f4a261', '#22a4a8', '#ec6fc0', '#4cbf6b', '#5b7cf0', '#e76f51'];
  const useDonut = ['restaurant', 'electronics', 'grocery', 'clothing'].includes(store?.type);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d; });
  const trend = days.map((d) => ({
    day: d.toLocaleDateString(undefined, { weekday: 'short' }),
    units: moves.filter((m) => m.type === 'out' && new Date(m.createdAt).toDateString() === d.toDateString()).reduce((n, m) => n + (m.quantity || 0), 0),
  }));
  const catMap = {};
  products.forEach((p) => { const k = p.category?.name || 'Others'; catMap[k] = (catMap[k] || 0) + (p.quantity || 0); });
  const byCategory = Object.entries(catMap).map(([name, value]) => ({ name, value })).filter((c) => c.value > 0).sort((a, b) => b.value - a.value).slice(0, 7);
  const topItems = [...products].sort((a, b) => (b.quantity || 0) - (a.quantity || 0)).slice(0, 4);

  return (
    <div>
      <div className="stat-row">
        {cards.map((c, i) => (
          <div className="stat-tile" key={c.label} style={{ background: `var(--tint-${['a', 'b', 'c', 'd'][i % 4]})` }}>
            <div className="ico"><c.icon size={22} color={c.color} /></div>
            <div>
              <div className="lbl">{c.label}</div>
              <div className="val">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h3 style={{ fontWeight: 700 }}>Stock Movement Trend</h3>
            <span className="badge badge-info">Last 7 days · units out</span>
          </div>
          <div style={{ height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ left: -15, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="units" stroke="var(--accent)" strokeWidth={2.5} fill="url(#trendFill)" dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Top {theme.items}</h3>
          {topItems.length === 0 ? <div className="empty-state">Nothing here yet</div> : topItems.map((p) => (
            <div className="pop-row" key={p._id}>
              <ProductThumb product={p} type={store?.type} size={42} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="n">{p.name}</div>
                <div className="s">{p.quantity} {p.unit || 'pcs'} in stock</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="dash-grid even">
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Stock by Category</h3>
          {byCategory.length === 0 ? <div className="empty-state">No stock data yet</div> : (
            <div style={{ height: 230 }}>
              <ResponsiveContainer width="100%" height="100%">
                {useDonut ? (
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                      {byCategory.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                ) : (
                  <BarChart data={byCategory} margin={{ left: -15, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {byCategory.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
          {useDonut && byCategory.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 0.9rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {byCategory.map((c, i) => <span key={c.name}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: PALETTE[i % PALETTE.length], marginRight: 5 }} />{c.name}</span>)}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <h3 style={{ fontWeight: 700 }}>Recent Activity</h3>
            <Link to="/app/transactions" style={{ fontSize: '0.85rem' }}>View all</Link>
          </div>
          {moves.length === 0 ? <div className="empty-state">No stock movements yet</div> : moves.slice(0, 5).map((m) => (
            <div className="pop-row" key={m._id}>
              <ProductThumb name={m.product?.name} type={store?.type} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="n">{m.product?.name || 'Product'}</div>
                <div className="s">{m.type} · {m.quantity} {m.product?.unit || 'units'} · {new Date(m.createdAt).toLocaleDateString()}</div>
              </div>
              <span className={`badge badge-${m.type === 'in' || m.type === 'return' ? 'success' : m.type === 'out' ? 'info' : 'warning'}`}>{m.type}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontWeight: 600 }}>Reorder Recommendations</h3>
            <Link to="/app/reorder" style={{ fontSize: '0.85rem' }}>View all</Link>
          </div>
          {reorder.length === 0 ? (
            <div className="empty-state">No urgent reorders</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{theme.item}</th>
                    <th>Stock</th>
                    <th>Days Left</th>
                    <th>Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {reorder.map((r) => (
                    <tr key={r.product._id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{r.product.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.product.sku}</div>
                      </td>
                      <td>{r.product.quantity} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{r.product.unit || 'pcs'}</span></td>
                      <td>{r.daysOfCover}</td>
                      <td>
                        <span className={`badge badge-${r.urgency === 'critical' ? 'danger' : r.urgency === 'high' ? 'warning' : 'info'}`}>
                          {r.urgency}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontWeight: 600 }}>Predicted Stockouts (14d)</h3>
          </div>
          {stockouts.length === 0 ? (
            <div className="empty-state">No stockouts predicted</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{theme.item}</th>
                    <th>Days Until</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {stockouts.map((s) => (
                    <tr key={s.product._id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{s.product.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.product.sku}</div>
                      </td>
                      <td>{s.daysUntilStockout}</td>
                      <td>
                        <span className={`badge badge-${s.risk === 'critical' || s.risk === 'already_out' ? 'danger' : s.risk === 'high' ? 'warning' : 'info'}`}>
                          {s.risk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Recent Alerts</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {alerts.map((a) => (
              <div key={a._id} style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.75rem', background: 'var(--bg-tertiary)', borderRadius: '8px'
              }}>
                <span className={`badge badge-${a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'info'}`}>
                  {a.type}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{a.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{a.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
