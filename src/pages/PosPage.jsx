import { useContext } from 'react';
import { formatRp } from '../lib/format.js';
import RupiahInput from '../components/ui/RupiahInput.jsx';
import SearchableModelDropdown from '../components/ui/SearchableModelDropdown.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function PosPage() {
  const { dark, db, posModelFilter, setPosModelFilter, posUnitId, setPosUnitId, posPrice, setPosPrice, posExtraCost, setPosExtraCost, posPayMethod, setPosPayMethod, posCustId, setPosCustId, receiptOrder, isSuperAdmin, isAdmin, isSeller, isRegularSeller, roleUnits, posUnits, selectedPosUnit, card, subText, inputCls, handlePosSubmit, handleVerifySale } = useContext(AppContext);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <form onSubmit={handlePosSubmit} className={`p-5 rounded-2xl ${card} space-y-4`}>
        <h3 className="font-bold text-base">Point of Sales ({isRegularSeller ? 'Unit Resmi Only' : 'Semua Kategori'})</h3>
        <SearchableModelDropdown value={posModelFilter} onChange={m => { setPosModelFilter(m); setPosUnitId(''); }} units={roleUnits.filter(u => u.status === 'AVAILABLE')} dark={dark} defaultInStockOnly={true} />
        <select value={posUnitId} onChange={e => { setPosUnitId(e.target.value); const u = roleUnits.find(x => x.id === e.target.value); if (u) setPosPrice(u.posting_price || u.official_setor); }} className={`w-full px-3 py-2.5 rounded-xl text-xs ${inputCls}`} required>
          <option value="">-- Pilih Unit ({posUnits.length} tersedia) --</option>
          {posUnits.map(u => <option key={u.id} value={u.id}>{u.model} ({u.category}) • {u.imei_1} — Setor {formatRp(u.official_setor)}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="text-xs opacity-75 mb-1 block">Harga Jual Aktual</label><RupiahInput value={posPrice} onChange={setPosPrice} dark={dark} className={inputCls} /></div>
          <div><label className="text-xs opacity-75 mb-1 block">Biaya Tambahan</label><RupiahInput value={posExtraCost} onChange={setPosExtraCost} dark={dark} className={inputCls} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select value={posCustId} onChange={e => setPosCustId(e.target.value)} className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}>
            <option value="">-- Customer Umum --</option>
            {db.customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={posPayMethod} onChange={e => setPosPayMethod(e.target.value)} className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}>
            <option value="BANK">BANK (Transfer BCA)</option>
            <option value="CASH">CASH (Tunai Toko)</option>
          </select>
        </div>
        {selectedPosUnit && (
          <div className={`p-3 rounded-xl text-xs font-mono ${dark ? 'bg-black/40' : 'bg-amber-50'}`}>
            Setor: {formatRp(selectedPosUnit.official_setor)} • Cuan Seller: <strong className="text-emerald-400">{formatRp(posPrice - selectedPosUnit.official_setor - posExtraCost)}</strong>
          </div>
        )}
        <button type="submit" disabled={isAdmin} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black font-bold text-sm disabled:opacity-50">
          {isSeller ? 'Ajukan Penjualan (PENDING)' : 'Proses & Selesaikan'}
        </button>
      </form>

      <div className="space-y-4">
        <div className={`p-5 rounded-2xl ${card}`}>
          <h3 className="font-bold text-sm mb-2">Struk Transaksi</h3>
          {receiptOrder ? (
            <div className="text-xs font-mono space-y-1">
              <div className="font-black text-[#D4AF37]">{db.settings.storeName}</div>
              <div>{receiptOrder.invoice} • {receiptOrder.status} • {receiptOrder.payment_method}</div>
              <div>{receiptOrder.model} ({receiptOrder.imei_1})</div>
              <div className="font-bold text-emerald-400">Total: {formatRp(receiptOrder.actual_selling_price)}</div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => window.print()} className="flex-1 py-1.5 rounded-lg border border-white/20">Cetak</button>
                <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Struk ${db.settings.storeName}\n${receiptOrder.invoice}\n${receiptOrder.model}\nTotal: ${formatRp(receiptOrder.actual_selling_price)}`)}`, '_blank')} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-sans font-bold">WhatsApp</button>
              </div>
            </div>
          ) : <p className={`text-xs ${subText}`}>Belum ada transaksi baru.</p>}
        </div>

        {!isSeller && db.sales.some(s => s.status === 'PENDING') && (
          <div className={`p-5 rounded-2xl ${card} space-y-2`}>
            <h4 className="font-bold text-sm text-amber-400">Verifikasi Setoran PENDING</h4>
            {db.sales.filter(s => s.status === 'PENDING').map(s => (
              <div key={s.id} className="p-2.5 rounded-xl border border-white/10 flex justify-between items-center text-xs">
                <span>{s.invoice} — {s.seller_name} ({formatRp(s.official_setor)})</span>
                {isSuperAdmin && <button onClick={() => handleVerifySale(s)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold">Verifikasi</button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
