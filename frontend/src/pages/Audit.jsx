import { useEffect, useState } from 'react';
import { analyticsAPI } from '../api/client';

export default function Audit() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.auditLogs({ limit: 50 })
      .then((res) => setLogs(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Audit Logs</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Immutable trail of system actions</p>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">No audit logs yet</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>User</th>
                  <th>Severity</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(l.createdAt).toLocaleString()}</td>
                    <td><span className="badge badge-info">{l.action}</span></td>
                    <td>{l.entity}</td>
                    <td>{l.user?.name || '—'}</td>
                    <td>
                      <span className={`badge badge-${l.severity === 'critical' ? 'danger' : l.severity === 'warning' ? 'warning' : 'muted'}`}>
                        {l.severity}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{l.ipAddress || '—'}</td>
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
