import { useState } from 'react';
import { X } from 'lucide-react';
import RupiahInput from '../ui/RupiahInput.jsx';

export default function PurchaseFormModal({ dark, inputCls, card, item, suppliers = [], existingPurchases = [], onClose, onSave }) {
  const isEdit = !!item;
  const today = new Date().toISOString().slice(0, 10);
  const [code, setCode] = useState(item?.code || `PO-${new Date().getFullYear()}-${String((existingPurchases?.length || 0) + 1).padStart(3, '0')}`);
  const [date, setDate] = useState(item?.date ? String(item.date).slice(0, 10) : today);
  const [supplierId, setSupplierId] = useState(() => {
    if (!item) return suppliers[0]?.id || '';
    const byId = suppliers.find(s => s.id === item.supplier_id);
    if (byId) return byId.id;
    const byName = suppliers.find(s => s.name === item.supplier_name);
    if (byName) return byName.id;
    return item.supplier_name ? '__legacy' : (suppliers[0]?.id || '');
  });
  const [unitCount, setUnitCount] = useState(item?.unit_count ?? 1);
  const [totalCost, setTotalCost] = useState(item?.total_cost || 0);
  const [status, setStatus] = useState(item?.status || 'ORDERED');
  const [payable, setPayable] = useState(item?.payable || 0);
  const [note, setNote] = useState(item?.note || '');
  const [err, setErr] = useState('');
  const fieldCls = `w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`;
  const selectedSupplier = suppliers.find(s => s.id === supplierId) || null;

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    const cleanCode = code.trim();
    if (!cleanCode) return setErr('Kode PO wajib diisi.');
    const supplierName = supplierId === '__legacy' ? (item?.supplier_name || '') : (selectedSupplier?.name || '');
    if (!supplierName) return setErr('Supplier wajib dipilih.');
    if (!date) return setErr('Tanggal PO wajib diisi.');
    const count = Number(unitCount) || 0;
    if (count <= 0) return setErr('Jumlah unit harus lebih dari 0.');
    let dateIso = new Date().toISOString();
    try { dateIso = new Date(`${date}T00:00:00.000Z`).toISOString(); } catch { /* fallback */ }
    onSave({
      code: cleanCode, date: dateIso,
      supplier_id: supplierId === '__legacy' ? null : supplierId,
      supplier_name: supplierName,
      unit_count: count,
      total_cost: Number(totalCost) || 0,
      status,
      payable: Number(payable) || 0,
      note: note.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form onSubmit={submit} className={`w-full max-w-lg rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}>
        <div className="flex justify-between items-center">
          <h3 className="font-black text-lg">{isEdit ? 'Edit Purchase Order' : 'Tambah Purchase Order'}</h3>
          <button type="button" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Kode PO</label>
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="PO-2026-003" className={fieldCls} required />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Tanggal</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={fieldCls} required />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Supplier</label>
          <select value={supplierId} onChange={e => setSupplierId(e.target.value)} className={fieldCls} required>
            <option value="">-- Pilih Supplier --</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            {supplierId === '__legacy' && <option value="__legacy">{item?.supplier_name} (data lama)</option>}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Jumlah Unit</label>
            <input type="number" min="1" value={unitCount} onChange={e => setUnitCount(e.target.value)} className={fieldCls} required />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Status PO</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className={fieldCls}>
              <option value="ORDERED">ORDERED</option>
              <option value="PARTIAL">PARTIAL</option>
              <option value="RECEIVED">RECEIVED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Total Biaya</label>
            <RupiahInput value={totalCost} onChange={setTotalCost} dark={dark} className={inputCls} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Hutang / Payable</label>
            <RupiahInput value={payable} onChange={setPayable} dark={dark} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Catatan</label>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Catatan PO" className={fieldCls} />
        </div>
        {err && <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">{err}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-white/15 text-xs">Batal</button>
          <button type="submit" className="px-5 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold">Simpan</button>
        </div>
      </form>
    </div>
  );
}
