import { useEffect, useState } from 'react';
import { Brain, Package, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react';
import { analyticsAPI } from '../api/client';

export default function Reorder() {
  const [data, setData] = useState([]);
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [horizon, setHorizon] = useState(14);
  const [selected, setSelected] = useState(null);

  const loadReorder = () => {
    setLoading(true);
    analyticsAPI.reorder()
      .then((res) => setData(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const loadForecasts = (days = horizon) => {
    setForecastLoading(true);
    analyticsAPI.storeForecasts(days)
      .then((res) => {
        const list = res.data.data || [];
        setForecasts(list);
        if (list.length && !selected) setSelected(list[0]);
      })
      .catch(console.error)
      .finally(() => setForecastLoading(false));
  };

  useEffect(() => {
    loadReorder();
    loadForecasts(horizon);
  }, []);

  const refreshForecasts = () => {
    loadForecasts(horizon);
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>AI Demand Forecasting & Reorder</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Predictions from historical sales (exponential smoothing) — not fixed sample numbers
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Horizon</label>
          <select
            className="input"
            style={{ width: 100 }}
            value={horizon}
            onChange={(e) => {
              const d = Number(e.target.value);
              setHorizon(d);
              loadForecasts(d);
            }}
          >
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
          </select>
          <button className="btn btn-secondary btn-sm" onClick={refreshForecasts}>
            <RefreshCw size={14} /> Recalculate
          </button>
        </div>
      </div>

      {/* AI Forecast demo cards */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Brain size={20} color="var(--accent)" />
          <h3 style={{ fontWeight: 600, margin: 0 }}>AI-Powered Demand Forecast</h3>
        </div>

        {forecastLoading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : forecasts.length === 0 ? (
          <div className="empty-state">No products to forecast. Add stock movements (sales/out) to build history.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 280px) 1fr', gap: '1rem' }}>
            <div style={{ maxHeight: 360, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {forecasts.map((f) => (
                <button
                  key={f.product._id}
                  type="button"
                  onClick={() => setSelected(f)}
                  style={{
                    textAlign: 'left',
                    padding: '0.65rem 0.75rem',
                    borderRadius: 10,
                    border: selected?.product?._id === f.product._id ? '2px solid var(--accent)' : '1px solid var(--border)',
                    background: selected?.product?._id === f.product._id ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{f.product.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{f.product.sku}</div>
                  {f.expectedShortage > 0 && (
                    <span className="badge badge-danger" style={{ marginTop: 4 }}>Shortage {f.expectedShortage}</span>
                  )}
                </button>
              ))}
            </div>

            {selected && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div className="stat-tile" style={{ background: 'var(--tint-a)' }}>
                    <div className="ico"><Package size={20} /></div>
                    <div>
                      <div className="lbl">Current stock</div>
                      <div className="val">{selected.currentStock}</div>
                      <div className="sub">{selected.product.unit || 'units'}</div>
                    </div>
                  </div>
                  <div className="stat-tile" style={{ background: 'var(--tint-b)' }}>
                    <div className="ico"><TrendingUp size={20} /></div>
                    <div>
                      <div className="lbl">Predicted demand</div>
                      <div className="val">{selected.predictedDemand}</div>
                      <div className="sub">next {selected.horizonDays} days</div>
                    </div>
                  </div>
                  <div className="stat-tile" style={{ background: selected.expectedShortage > 0 ? 'var(--tint-c)' : 'var(--tint-d)' }}>
                    <div className="ico"><AlertTriangle size={20} /></div>
                    <div>
                      <div className="lbl">Expected shortage</div>
                      <div className="val">{selected.expectedShortage}</div>
                      <div className="sub">{selected.expectedShortage > 0 ? 'action needed' : 'covered'}</div>
                    </div>
                  </div>
                  <div className="stat-tile" style={{ background: 'var(--tint-a)' }}>
                    <div className="ico"><Brain size={20} /></div>
                    <div>
                      <div className="lbl">Recommended reorder</div>
                      <div className="val">{selected.recommendedReorder}</div>
                      <div className="sub">incl. 7-day safety</div>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Method: <strong>{selected.method}</strong> · Avg daily demand: <strong>{selected.averageDailyDemand}</strong>
                  {' · '}Confidence: <strong>{selected.confidence}</strong>
                  {' · '}Based on {selected.historyTransactions} sales in last {selected.historyDays} days
                </div>

                {selected.dailyForecasts?.length > 0 && (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Predicted</th>
                          <th>Low (conf.)</th>
                          <th>High (conf.)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.dailyForecasts.slice(0, 10).map((d) => (
                          <tr key={d.date}>
                            <td>{new Date(d.date).toLocaleDateString()}</td>
                            <td style={{ fontWeight: 600 }}>{d.predictedDemand}</td>
                            <td>{d.confidenceLower}</td>
                            <td>{d.confidenceUpper}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Classic reorder recommendations */}
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Smart Reorder Recommendations</h3>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : data.length === 0 ? (
          <div className="empty-state">All products are sufficiently stocked</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current</th>
                  <th>Days of Cover</th>
                  <th>Lead Time</th>
                  <th>Recommended Qty</th>
                  <th>Est. Cost</th>
                  <th>Urgency</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.product._id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{r.product.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.product.sku}</div>
                    </td>
                    <td>{r.product.quantity}</td>
                    <td>{r.daysOfCover}</td>
                    <td>{r.leadTimeDays}d</td>
                    <td style={{ fontWeight: 600 }}>{r.recommendedQty}</td>
                    <td>${r.estimatedCost?.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                    <td>
                      <span className={`badge badge-${r.urgency === 'critical' ? 'danger' : r.urgency === 'high' ? 'warning' : 'info'}`}>
                        {r.urgency}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', maxWidth: 200 }}>{r.reason}</td>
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
