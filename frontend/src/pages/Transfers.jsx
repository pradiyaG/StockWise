import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, X, Send } from 'lucide-react';
import { productsAPI, storesAPI, transactionsAPI } from '../api/client';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';

export default function Transfers() {
  const { store } = useStore();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    productId: '',
    toStoreId: '',
    quantity: '',
    notes: '',
    requiresApproval: true,
  });
  const [message, setMessage] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, sRes, hRes] = await Promise.all([
        productsAPI.getAll({ limit: 200 }),
        storesAPI.list(),
        transactionsAPI.transferHistory({ limit: 50 }),
      ]);
      setProducts(pRes.data.data || pRes.data || []);
      const allStores = sRes.data.data || sRes.data || [];
      setBranches(allStores.filter((s) => s._id !== store?._id));
      setHistory(hRes.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (store?._id) load();
  }, [store?._id]);

  const selectedProduct = products.find((p) => p._id === form.productId);

  const submit = async (e) => {
    e.preventDefault();
    setMessage(null);
    if (!form.productId || !form.toStoreId || !form.quantity) {
      setMessage({ type: 'error', text: 'Select product, destination branch, and quantity' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await transactionsAPI.initiateTransfer({
        productId: form.productId,
        toStoreId: form.toStoreId,
        quantity: Number(form.quantity),
        notes: form.notes,
        requiresApproval: form.requiresApproval,
      });
      setMessage({ type: 'success', text: res.data.message || 'Transfer submitted' });
      setForm({ productId: '', toStoreId: '', quantity: '', notes: '', requiresApproval: true });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message || 'Transfer failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const decide = async (tx, approved) => {
    try {
      // Use outbound id — history may show in or out leg
      const id = tx.transferDirection === 'out' ? tx._id : tx.relatedTransaction;
      if (!id) {
        alert('Cannot decide this transfer leg');
        return;
      }
      const res = await transactionsAPI.decideTransfer(id, {
        approved,
        comments: approved ? 'Approved from Transfers page' : 'Rejected from Transfers page',
      });
      setMessage({ type: 'success', text: res.data.message });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Decision failed');
    }
  };

  const canApprove = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'owner' || user?.permissions?.canApprove;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Multi-Branch Stock Transfer</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Move stock between your branches with optional approval and full transaction history
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }} className="dash-grid even">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Send size={18} color="var(--accent)" />
            <h3 style={{ fontWeight: 600, margin: 0 }}>Initiate transfer</h3>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            From: <strong>{store?.name || 'Current branch'}</strong>
          </p>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label className="label">Product</label>
              <select
                className="input"
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
                required
              >
                <option value="">Select product…</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku}) — {p.quantity} {p.unit || 'pcs'} on hand
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Destination branch</label>
              <select
                className="input"
                value={form.toStoreId}
                onChange={(e) => setForm({ ...form, toStoreId: e.target.value })}
                required
              >
                <option value="">Select branch…</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </select>
              {branches.length === 0 && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Create another store/branch under the same account to enable transfers.
                </p>
              )}
            </div>
            <div>
              <label className="label">Quantity{selectedProduct?.unit ? ` (${selectedProduct.unit})` : ''}</label>
              <input
                className="input"
                type="number"
                min="1"
                max={selectedProduct?.availableQuantity || selectedProduct?.quantity || undefined}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
              />
              {selectedProduct && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Available: {selectedProduct.availableQuantity ?? selectedProduct.quantity} {selectedProduct.unit || 'pcs'}
                </p>
              )}
            </div>
            <div>
              <label className="label">Notes</label>
              <input
                className="input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional reason / reference"
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={form.requiresApproval}
                onChange={(e) => setForm({ ...form, requiresApproval: e.target.checked })}
              />
              Require manager approval before stock moves
            </label>
            {message && (
              <div
                style={{
                  padding: '0.65rem 0.75rem',
                  borderRadius: 8,
                  background: message.type === 'error' ? 'rgba(239,68,68,.12)' : 'rgba(34,197,94,.12)',
                  color: message.type === 'error' ? '#b91c1c' : '#15803d',
                  fontSize: '0.9rem',
                }}
              >
                {message.text}
              </div>
            )}
            <button className="btn btn-primary" type="submit" disabled={submitting || branches.length === 0}>
              <ArrowLeftRight size={16} /> {submitting ? 'Submitting…' : 'Transfer stock'}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '0.75rem' }}>How it works</h3>
          <ol style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            <li>Choose a product at <strong>{store?.name}</strong> and a destination branch.</li>
            <li>System records a linked transfer pair (out + in) with a shared group ID.</li>
            <li>If approval is required, quantity is <em>reserved</em> at source until approved.</li>
            <li>On approve: source decreases, destination increases (SKU matched / created).</li>
            <li>Full history appears below and in Stock Movements.</li>
          </ol>
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--bg-tertiary)', borderRadius: 10, fontSize: '0.85rem' }}>
            <strong>Example</strong>
            <div>Branch A has 100 · Branch B has 15 · Transfer 25</div>
            <div>After approval → A: 75 · B: 40</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Transfer history</h3>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : history.length === 0 ? (
          <div className="empty-state">No transfers yet</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>From → To</th>
                  <th>Direction</th>
                  <th>Status</th>
                  <th>By</th>
                  <th>Ref</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {history.map((t) => (
                  <tr key={t._id}>
                    <td>{new Date(t.createdAt).toLocaleString()}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{t.product?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.product?.sku}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{t.quantity} {t.product?.unit || ''}</td>
                    <td style={{ fontSize: '0.85rem' }}>
                      {(t.fromStore?.name || t.locationFrom || '—')} → {(t.toStore?.name || t.locationTo || '—')}
                    </td>
                    <td>
                      <span className={`badge badge-${t.transferDirection === 'out' ? 'warning' : 'info'}`}>
                        {t.transferDirection || t.type}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${t.status === 'completed' ? 'success' : t.status === 'pending' ? 'warning' : t.status === 'rejected' ? 'danger' : 'info'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{t.performedBy?.name}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.reference}</td>
                    <td>
                      {canApprove && t.status === 'pending' && t.transferDirection === 'out' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-success btn-sm" type="button" onClick={() => decide(t, true)} title="Approve">
                            <Check size={14} />
                          </button>
                          <button className="btn btn-danger btn-sm" type="button" onClick={() => decide(t, false)} title="Reject">
                            <X size={14} />
                          </button>
                        </div>
                      )}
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
