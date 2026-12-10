import { useEffect, useState } from 'react';
import { analyticsAPI } from '../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function Analytics() {
  const [stockouts, setStockouts] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsAPI.stockouts(30),
      analyticsAPI.anomalies(14),
      analyticsAPI.dashboard(),
    ])
      .then(([s, a, d]) => {
        setStockouts(s.data.data);
        setAnomalies(a.data.data);
        setStats(d.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const healthData = (stats?.healthDistribution || []).map((b) => ({
    range: b._id === 'other' ? 'Other' : `${b._id}-${b._id + 19}`,
    count: b.count,
  }));

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Analytics & Insights</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Demand forecasts, stockout prediction & anomaly detection</p>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Inventory Health Distribution</h3>
          {healthData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={healthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="range" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">No health data yet</div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Detected Anomalies (14d)</h3>
          {anomalies.length === 0 ? (
            <div className="empty-state">No anomalies detected</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 220, overflowY: 'auto' }}>
              {anomalies.map((a, i) => (
                <div key={i} style={{ padding: '0.6rem', background: 'var(--bg-tertiary)', borderRadius: 8, fontSize: '0.85rem' }}>
                  <strong>{a.product.name}</strong> — {a.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Stockout Predictions (30 days)</h3>
        {stockouts.length === 0 ? (
          <div className="empty-state">No stockouts predicted in the next 30 days</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current Qty</th>
                  <th>Days Until Stockout</th>
                  <th>Predicted Date</th>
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
                    <td>{s.product.quantity ?? '—'}</td>
                    <td>{s.daysUntilStockout}</td>
                    <td>{new Date(s.predictedDate).toLocaleDateString()}</td>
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
  );
}
