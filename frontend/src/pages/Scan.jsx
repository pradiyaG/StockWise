import { useState } from 'react';
import { ScanBarcode, Search } from 'lucide-react';
import { productsAPI, transactionsAPI } from '../api/client';

export default function Scan() {
  const [code, setCode] = useState('');
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [txQty, setTxQty] = useState(1);
  const [txType, setTxType] = useState('out');
  const [msg, setMsg] = useState('');

  const lookup = async (e) => {
    e?.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    setProduct(null);
    setMsg('');
    try {
      const res = await productsAPI.byBarcode(code.trim());
      setProduct(res.data.data);
    } catch {
      setError('No product found for this barcode / SKU');
    } finally {
      setLoading(false);
    }
  };

  const quickTx = async () => {
    if (!product) return;
    try {
      const res = await transactionsAPI.create({
        productId: product._id,
        type: txType,
        quantity: Number(txQty),
        notes: 'Quick scan transaction',
      });
      setMsg(res.data.requiresApproval
        ? 'Transaction submitted for approval'
        : `Success! New qty: ${res.data.product?.quantity ?? 'updated'}`);
      // refresh product
      const refreshed = await productsAPI.getOne(product._id);
      setProduct(refreshed.data.data);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Transaction failed');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Barcode / QR Scan</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Enter or scan a barcode / SKU to look up and adjust stock
        </p>
      </div>

      <div className="card" style={{ maxWidth: 520, marginBottom: '1.25rem' }}>
        <form onSubmit={lookup} style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ScanBarcode size={20} color="var(--text-muted)" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Scan or type barcode / SKU..."
              autoFocus
              style={{ flex: 1, border: 'none', background: 'transparent', boxShadow: 'none' }}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={16} /> Lookup
          </button>
        </form>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
          Try seed barcodes: 8901234567890, 8901234567891, EL-001, etc.
        </p>
      </div>

      {error && (
        <div className="card" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {product && (
        <div className="card" style={{ maxWidth: 520 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ fontWeight: 700 }}>{product.name}</h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {product.sku} · {product.barcode || 'no barcode'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{product.quantity}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>in stock</div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Type</label>
              <select value={txType} onChange={(e) => setTxType(e.target.value)}>
                <option value="out">Stock Out</option>
                <option value="in">Stock In</option>
                <option value="adjustment">Set Quantity</option>
              </select>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input type="number" min="1" value={txQty} onChange={(e) => setTxQty(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={quickTx}>
            Apply Transaction
          </button>
          {msg && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.875rem', color: 'var(--accent)' }}>{msg}</div>
          )}
        </div>
      )}
    </div>
  );
}
