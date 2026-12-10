import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { analyticsAPI, transactionsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Approvals() {
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const load = () => {
    setLoading(true);
    analyticsAPI.approvals({ status: 'pending' })
      .then((res) => setApprovals(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const decide = async (a, approved) => {
    if (a.relatedModel === 'Transaction') {
      try {
        if (a.type === 'stock_transfer') {
          await transactionsAPI.decideTransfer(a.relatedId, {
            approved,
            comments: approved ? 'Approved' : 'Rejected',
          });
        } else {
          await transactionsAPI.approve(a.relatedId, { approved, comments: approved ? 'Approved' : 'Rejected' });
        }
        load();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed');
      }
    }
  };

  const canApprove = user?.role === 'admin' || user?.role === 'manager' || user?.permissions?.canApprove;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Approvals</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Review pending stock transactions & requests</p>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : approvals.length === 0 ? (
          <div className="empty-state">No pending approvals 🎉</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {approvals.map((a) => (
              <div key={a._id} style={{
                padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '10px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem'
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{a.title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{a.description}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Requested by {a.requestedBy?.name} · {new Date(a.createdAt).toLocaleString()}
                    {' · '}<span className={`badge badge-${a.priority === 'high' || a.priority === 'urgent' ? 'danger' : 'info'}`}>{a.priority}</span>
                  </div>
                </div>
                {canApprove && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-success btn-sm" onClick={() => decide(a, true)}><Check size={16} /> Approve</button>
                    <button className="btn btn-danger btn-sm" onClick={() => decide(a, false)}><X size={16} /> Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
