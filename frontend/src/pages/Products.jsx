import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getTheme } from '../config/storeThemes';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { productsAPI, metaAPI } from '../api/client';
import { useStore, PERISHABLE, UNITS } from '../context/StoreContext';
import ProductThumb from '../components/ProductThumb';
import { fileToThumb } from '../utils/productImage';

function HealthRing({ score = 0 }) {
  const color = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--danger)';
  const bg = score >= 80 ? 'var(--success-soft)' : score >= 60 ? 'var(--warning-soft)' : 'var(--danger-soft)';
  return (
    <div className="health-ring" style={{ background: bg, color, border: `3px solid ${color}`, width: 40, height: 40, fontSize: '0.7rem' }}>
      {score}
    </div>
  );
}

function StatusBadge({ p }) {
  if (p.quantity <= 0) return <span className="badge badge-danger">Out of stock</span>;
  if (p.quantity <= p.reorderPoint) return <span className="badge badge-warning">Low stock</span>;
  return <span className="badge badge-success">In stock</span>;
}

function ExpiryCell({ date }) {
  if (!date) return <span>—</span>;
  const days = Math.ceil((new Date(date) - Date.now()) / 86400000);
  const cls = days < 0 ? 'badge-danger' : days <= 7 ? 'badge-warning' : 'badge-muted';
  return <span className={`badge ${cls}`}>{days < 0 ? 'Expired' : `${days}d left`}</span>;
}

export default function Products() {
  const { store } = useStore();
  const perishable = PERISHABLE.includes(store?.type);
  const units = UNITS[store?.type] || UNITS.other;
  const theme = getTheme(store?.type);
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(searchParams.get('status') || '');
  useEffect(() => { setStatus(searchParams.get('status') || ''); }, [searchParams]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [counts, setCounts] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({
    sku: '', name: '', costPrice: '', sellingPrice: '', quantity: 0,
    reorderPoint: 10, reorderQuantity: 50, barcode: '', category: '', supplier: '', unit: units[0], expiryDate: '', image: ''
  });

  const load = () => {
    setLoading(true);
    productsAPI.getAll({ search: search || undefined, status: status || undefined, category: categoryFilter || undefined, limit: 50 })
      .then((res) => setProducts(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
    productsAPI.counts().then((r) => setCounts(r.data.data)).catch(() => {});
  };

  useEffect(() => {
    load();
    metaAPI.categories().then((r) => setCategories(r.data.data)).catch(() => {});
    metaAPI.suppliers().then((r) => setSuppliers(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, status, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      sku: '', name: '', costPrice: '', sellingPrice: '', quantity: 0,
      reorderPoint: 10, reorderQuantity: 50, barcode: '', category: '', supplier: '', unit: units[0], expiryDate: '', image: ''
    });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      sku: p.sku, name: p.name, costPrice: p.costPrice, sellingPrice: p.sellingPrice,
      quantity: p.quantity, reorderPoint: p.reorderPoint, reorderQuantity: p.reorderQuantity,
      barcode: p.barcode || '', category: p.category?._id || '', supplier: p.supplier?._id || '', unit: p.unit || units[0],
      expiryDate: p.expiryDate ? p.expiryDate.slice(0, 10) : '', image: p.images?.[0] || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        costPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        quantity: Number(form.quantity),
        reorderPoint: Number(form.reorderPoint),
        reorderQuantity: Number(form.reorderQuantity),
        category: form.category || undefined,
        supplier: form.supplier || undefined,
        expiryDate: form.expiryDate || undefined,
        expiryTracking: !!form.expiryDate,
        images: form.image ? [form.image] : [],
      };
      delete payload.image;
      if (editing) {
        await productsAPI.update(editing._id, payload);
      } else {
        await productsAPI.create(payload);
      }
      setShowModal(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving product');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this product?')) return;
    await productsAPI.remove(id);
    load();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{theme.items}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Add {theme.items.toLowerCase()} and track stock levels for {store?.name}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={18} /> Add {theme.item}</button>
      </div>

      <div className="tabs">
        {[
          ['', 'All', counts.all],
          ['in', 'In stock', counts.in],
          ['low', 'Low stock', counts.low],
          ['out', 'Out of stock', counts.out],
          ...(perishable ? [['expiring', 'Expiring soon', counts.expiring]] : []),
        ].map(([key, label, n]) => (
          <button key={key} className={`tab ${status === key ? 'active' : ''}`} onClick={() => setStatus(key)}>
            {label} {n !== undefined && <span style={{ opacity: 0.8 }}>({n})</span>}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            placeholder={`Search ${theme.items.toLowerCase()} by name, SKU or barcode...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, border: 'none', background: 'transparent', boxShadow: 'none' }}
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">No products found</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Health</th>
                  <th>Image</th>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Qty</th>
                  <th>Status</th>
                  {perishable && <th>Expiry</th>}
                  <th>Reorder Pt</th>
                  <th>Cost</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td><HealthRing score={p.healthScore} /></td>
                    <td><ProductThumb product={p} type={store?.type} /></td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.sku}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name}</div>
                      {p.barcode && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.barcode}</div>}
                    </td>
                    <td>{p.category?.name || '—'}</td>
                    <td>{p.quantity} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{p.unit}</span></td>
                    <td><StatusBadge p={p} /></td>
                    {perishable && <td><ExpiryCell date={p.expiryDate} /></td>}
                    <td>{p.reorderPoint}</td>
                    <td>${p.costPrice?.toFixed(2)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}><Edit2 size={14} /></button>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(p._id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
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
              <h3 style={{ fontWeight: 600 }}>{editing ? `Edit ${theme.item}` : `New ${theme.item}`}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>SKU *</label>
                    <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required disabled={!!editing} />
                  </div>
                  <div className="form-group">
                    <label>Barcode</label>
                    <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Name *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Picture <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(auto-matched from the name — upload to replace)</span></label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <ProductThumb product={{ name: form.name, images: form.image ? [form.image] : [] }} type={store?.type} size={56} />
                    <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setForm({ ...form, image: await fileToThumb(f) }); }} />
                    {form.image && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, image: '' })}>Remove</button>}
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Cost Price *</label>
                    <input type="number" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Selling Price *</label>
                    <input type="number" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Quantity</label>
                    <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Unit</label>
                    <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                      {units.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Reorder Point</label>
                    <input type="number" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Reorder Qty</label>
                    <input type="number" value={form.reorderQuantity} onChange={(e) => setForm({ ...form, reorderQuantity: e.target.value })} />
                  </div>
                </div>
                {perishable && (
                  <div className="form-group">
                    <label>Expiry / best-before date</label>
                    <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label>Category</label>
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="">— Select —</option>
                      {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Supplier</label>
                    <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })}>
                      <option value="">— Select —</option>
                      {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
