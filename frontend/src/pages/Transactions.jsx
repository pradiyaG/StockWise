import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { transactionsAPI, productsAPI } from '../api/client';

export default function Transactions() {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productId: '', type: 'out', quantity: 1, notes: '', reference: '' });

  const load = () => {
    setLoading(true);
    transactionsAPI.getAll({ limit: 50 })
      .then((res) => setTxs(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    productsAPI.getAll({ limit: 100 }).then((r) => setProducts(r.data.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await transactionsAPI.create({
        productId: form.productId,
        type: form.type,
        quantity: Number(form.quantity),
        notes: form.notes,
        reference: form.reference,
      });
      setShowModal(false);
      setForm({ productId: '', type: 'out', quantity: 1, notes: '', reference: '' });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Transaction failed');
    }
  };

  const typeBadge = (t) => {
    const map = { in: 'success', out: 'info', adjustment: 'warning', damage: 'danger', return: 'success', transfer: 'muted' };
    return map[t] || 'muted';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Stock Movements</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Stock movements with validation & approval</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18} /> New Transaction</button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Prev → New</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t._id}>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(t.createdAt).toLocaleString()}</td>
                    <td><span className={`badge badge-${typeBadge(t.type)}`}>{t.type}</span></td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{t.product?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.product?.sku}</div>
                    </td>
                    <td>{t.quantity} {t.product?.unit || ''}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{t.previousQuantity} → {t.newQuantity}</td>
                    <td>${t.totalValue?.toFixed(2)}</td>
                    <td>
                      <span className={`badge badge-${t.status === 'completed' || t.status === 'approved' ? 'success' : t.status === 'pending' ? 'warning' : 'danger'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{t.performedBy?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 600 }}>New Transaction</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Product *</label>
                  <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required>
                    <option value="">— Select product —</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>{p.sku} – {p.name} (qty: {p.quantity} {p.unit || 'pcs'})</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Type *</label>
                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                      <option value="in">Stock In</option>
                      <option value="out">Stock Out</option>
                      <option value="adjustment">Adjustment</option>
                      <option value="damage">Damage</option>
                      <option value="return">Return</option>
                      <option value="transfer">Transfer</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Quantity * {(products.find((p) => p._id === form.productId)?.unit) ? `(${products.find((p) => p._id === form.productId).unit})` : ''}</label>
                    <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Reference</label>
                  <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="PO / SO number" />
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
