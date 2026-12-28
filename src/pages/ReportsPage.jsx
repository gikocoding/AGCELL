import { useContext } from 'react';
import { REPORT_TYPES } from '../constants/index.js';
import { exportCsv } from '../lib/export.js';
import { formatRp } from '../lib/format.js';
import { AppContext } from '../context/AppContext.jsx';

export default function ReportsPage() {
  const { dark, db, reportType, setReportType, canExport, card, inputCls } = useContext(AppContext);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <select value={reportType} onChange={e => setReportType(e.target.value)} className={`px-3 py-2 rounded-xl text-xs font-bold ${inputCls}`}>
          {REPORT_TYPES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        {canExport && (
          <div className="flex gap-2">
            <button onClick={() => exportCsv(`agcell_${reportType}.csv`, ['ID', 'Model', 'Setor'], db.sales.map(s => [s.invoice, s.model, formatRp(s.official_setor)]))} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">CSV</button>
            <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold">Print / PDF</button>
          </div>
        )}
      </div>
      <div className={`p-5 rounded-2xl ${card} text-xs`}>
        <div className="font-bold text-[#D4AF37] mb-2">{REPORT_TYPES.find(r => r.id === reportType)?.label}</div>
        <table className="w-full text-left">
          <thead className={dark ? 'bg-white/5' : 'bg-zinc-100'}><tr><th className="p-2.5">Invoice</th><th className="p-2.5">Model</th><th className="p-2.5">Seller</th><th className="p-2.5">Setor</th><th className="p-2.5">Margin</th></tr></thead>
          <tbody className="divide-y divide-white/5">{db.sales.map(s => <tr key={s.id}><td className="p-2.5 font-mono text-[#D4AF37]">{s.invoice}</td><td className="p-2.5">{s.model}</td><td className="p-2.5">{s.seller_name}</td><td className="p-2.5">{formatRp(s.official_setor)}</td><td className="p-2.5 text-emerald-400 font-bold">{formatRp(s.toko_margin)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
