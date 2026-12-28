import { useContext } from 'react';
import { Edit3, Plus, Trash2, Eye } from 'lucide-react';
import { formatDate, formatRp } from '../lib/format.js';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function PurchasingPage() {
  const { dark, db, setPurchaseModal, setPurchaseDetailModal, card, subText, handleDeletePurchase } = useContext(AppContext);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black text-sm">Purchasing / Pembelian Stok</h3>
          <p className={`text-[11px] ${subText}`}>Kelola Purchase Order: tambah, edit, dan hapus PO.</p>
        </div>
        <button onClick={() => setPurchaseModal({ item: null })} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black text-xs font-bold flex items-center gap-1.5">
          <Plus size={14} /> Tambah PO
        </button>
      </div>
      <div className={`rounded-2xl overflow-hidden ${card}`}>
        <div className="overflow-x-auto ag-scroll">
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-white/5' : 'bg-zinc-100'}><tr><th className="p-3">Kode PO</th><th className="p-3">Tanggal</th><th className="p-3">Supplier</th><th className="p-3">Unit</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Hutang</th><th className="p-3">Catatan</th><th className="p-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {db.purchases.length === 0 && <tr><td colSpan={9} className={`p-4 text-center ${subText}`}>Belum ada Purchase Order.</td></tr>}
              {db.purchases.map(p => (
                <tr key={p.id}>
                  <td className="p-3 font-mono font-bold text-[#D4AF37]">{p.code}</td>
                  <td className="p-3">{formatDate(p.date)}</td>
                  <td className="p-3">{p.supplier_name}</td>
                  <td className="p-3">{p.unit_count}</td>
                  <td className="p-3 font-bold">{formatRp(p.total_cost)}</td>
                  <td className="p-3"><StatusBadge status={p.status} /></td>
                  <td className="p-3">{formatRp(p.payable || 0)}</td>
                  <td className="p-3 opacity-75 max-w-[220px] truncate" title={p.note}>{p.note || '-'}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setPurchaseDetailModal({ purchase: p })} className="p-2 rounded-lg hover:bg-white/10 text-emerald-400" title="Detail & Manage Units"><Eye size={14} /></button>
                      <button onClick={() => setPurchaseModal({ item: p })} className="p-2 rounded-lg hover:bg-white/10 text-sky-400" title="Edit PO"><Edit3 size={14} /></button>
                      <button onClick={() => handleDeletePurchase(p)} className="p-2 rounded-lg hover:bg-white/10 text-red-400" title="Hapus PO"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
