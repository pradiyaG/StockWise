import { useState } from 'react';
import { FileText, FileSpreadsheet, Download, Package, ArrowLeftRight, AlertTriangle, CalendarClock, Truck } from 'lucide-react';
import client from '../api/client';
import { useStore } from '../context/StoreContext';

const REPORTS = [
  {
    id: 'inventory',
    title: 'Inventory report',
    desc: 'Full stock list with quantities, costs, and inventory value (PDF)',
    icon: Package,
    path: '/reports/inventory.pdf',
    ext: 'pdf',
    color: 'var(--tint-a)',
  },
  {
    id: 'movement',
    title: 'Stock movement report',
    desc: 'All inbound, outbound, transfers, and adjustments (Excel)',
    icon: ArrowLeftRight,
    path: '/reports/stock-movement.xlsx',
    ext: 'xlsx',
    color: 'var(--tint-b)',
  },
  {
    id: 'lowstock',
    title: 'Low-stock report',
    desc: 'Items at or below reorder point with suggested order qty (Excel)',
    icon: AlertTriangle,
    path: '/reports/low-stock.xlsx',
    ext: 'xlsx',
    color: 'var(--tint-c)',
  },
  {
    id: 'expiry',
    title: 'Expiry report',
    desc: 'Products expiring within 30 days and value at risk (Excel)',
    icon: CalendarClock,
    path: '/reports/expiry.xlsx',
    ext: 'xlsx',
    color: 'var(--tint-d)',
  },
  {
    id: 'supplier',
    title: 'Supplier purchase report',
    desc: 'Stock-in history by supplier with totals (Excel)',
    icon: Truck,
    path: '/reports/supplier-purchases.xlsx',
    ext: 'xlsx',
    color: 'var(--tint-a)',
  },
];

async function downloadReport(path, filename) {
  const res = await client.get(path, { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default function Reports() {
  const { store } = useStore();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const handleDownload = async (r) => {
    setError(null);
    setBusy(r.id);
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      const safeName = (store?.name || 'store').replace(/\s+/g, '-').toLowerCase();
      await downloadReport(r.path, `${r.id}-${safeName}-${stamp}.${r.ext}`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Download failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>One-Click Business Reports</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Generate downloadable PDF and Excel outputs for demos and operations — scoped to <strong>{store?.name}</strong>
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 10, background: 'rgba(239,68,68,.12)', color: '#b91c1c' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        {REPORTS.map((r) => {
          const Icon = r.icon;
          const isPdf = r.ext === 'pdf';
          return (
            <div key={r.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: r.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    {isPdf ? <FileText size={12} /> : <FileSpreadsheet size={12} />}
                    {r.ext.toUpperCase()}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', flex: 1, margin: 0 }}>{r.desc}</p>
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy === r.id}
                onClick={() => handleDownload(r)}
              >
                <Download size={16} />
                {busy === r.id ? 'Generating…' : 'Download'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
