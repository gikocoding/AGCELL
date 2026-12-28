import { useContext } from 'react';
import { Check } from 'lucide-react';
import { formatDate, formatDateTime, formatRp } from '../lib/format.js';
import { calculateProfitSplit } from '../lib/profitSplit.js';
import ProfitSplitEditor from '../components/modals/ProfitSplitEditor.jsx';
import RupiahInput from '../components/ui/RupiahInput.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function FinancePage() {
  const { dark, db, financeSubTab, setFinanceSubTab, simMargin, setSimMargin, simInstallment, setSimInstallment, simCoreEnabled, setSimCoreEnabled, txForm, setTxForm, notify, updateDb, isSuperAdmin, metrics, card, subText, inputCls, handleToggleInstallmentPaid, handleSaveProfitSplit } = useContext(AppContext);
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[['overview', 'Cash Flow (BANK & CASH)'], ['installments', 'Cicilan 24 Bln'], ['distribution', 'Bagi Hasil & Simulator'], ['split', 'Atur Bagi Hasil']].map(([id, lbl]) => (
          <button key={id} onClick={() => setFinanceSubTab(id)} className={`px-4 py-2 rounded-xl text-xs font-bold ${financeSubTab === id ? 'bg-[#D4AF37] text-black' : card}`}>{lbl}</button>
        ))}
      </div>
      {financeSubTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {db.cash_accounts.map(a => (
              <div key={a.id} className={`p-4 rounded-2xl ${card}`}>
                <div className={`text-[10px] uppercase ${subText}`}>{a.name} ({a.type})</div>
                <div className="text-xl font-black text-emerald-400 mt-1">{formatRp(a.balance)}</div>
              </div>
            ))}
          </div>
          {isSuperAdmin && (
            <form onSubmit={e => {
              e.preventDefault(); if (txForm.amount <= 0) return;
              const d = txForm.type === 'IN' ? txForm.amount : -txForm.amount;
              updateDb(p => ({ ...p, cash_accounts: p.cash_accounts.map(a => a.id === txForm.account_id ? { ...a, balance: a.balance + d } : a), cash_transactions: [{ id: 'tx_' + Date.now(), date: new Date().toISOString(), ...txForm }, ...p.cash_transactions] }));
              setTxForm({ type: 'IN', account_id: 'acc_bca', category: 'Operasional', amount: 0, note: '' }); notify('Kas diperbarui.');
            }} className={`p-4 rounded-2xl ${card} grid grid-cols-1 sm:grid-cols-5 gap-2`}>
              <select value={txForm.type} onChange={e => setTxForm(f => ({ ...f, type: e.target.value }))} className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}><option value="IN">IN</option><option value="OUT">OUT</option></select>
              <select value={txForm.account_id} onChange={e => setTxForm(f => ({ ...f, account_id: e.target.value }))} className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}>{db.cash_accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
              <RupiahInput value={txForm.amount} onChange={v => setTxForm(f => ({ ...f, amount: v }))} dark={dark} className={inputCls} />
              <input value={txForm.note} onChange={e => setTxForm(f => ({ ...f, note: e.target.value }))} placeholder="Keterangan" className={`px-3 py-2 rounded-xl text-xs ${inputCls}`} />
              <button type="submit" className="rounded-xl bg-[#D4AF37] text-black text-xs font-bold">Simpan</button>
            </form>
          )}
        </div>
      )}
      {financeSubTab === 'installments' && (() => {
        const paidCount = db.installments.filter(i => i.status === 'Sudah dibayar').length;
        const totalInstall = db.installments.reduce((s, i) => s + (Number(i.amount) || 0), 0);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-[10px] uppercase ${subText}`}>Total Cicilan</div><div className="text-lg font-black mt-1">{formatRp(totalInstall)}</div></div>
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-[10px] uppercase ${subText}`}>Sudah Dibayar</div><div className="text-lg font-black text-emerald-400 mt-1">{formatRp(metrics.paidInst)}</div></div>
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-[10px] uppercase ${subText}`}>Belum Dibayar</div><div className="text-lg font-black text-amber-400 mt-1">{formatRp(metrics.remInst)}</div></div>
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-[10px] uppercase ${subText}`}>Progress</div><div className="text-lg font-black text-[#D4AF37] mt-1">{paidCount} / {db.installments.length} <span className="text-xs font-normal opacity-70">bulan</span></div></div>
            </div>
            <div className={`rounded-2xl overflow-hidden ${card} max-h-[28rem] overflow-y-auto ag-scroll`}>
              <table className="w-full text-xs text-left">
                <thead className={`sticky top-0 ${dark ? 'bg-[#141416]' : 'bg-white'}`}><tr><th className="p-3">Bulan</th><th className="p-3">Jatuh Tempo</th><th className="p-3">Nominal</th><th className="p-3">Status</th><th className="p-3">Tanggal Bayar</th>{isSuperAdmin && <th className="p-3">Aksi</th>}</tr></thead>
                <tbody className="divide-y divide-white/5">
                  {db.installments.map(i => {
                    const paid = i.status === 'Sudah dibayar';
                    return (
                      <tr key={i.month}>
                        <td className="p-3 font-bold">Ke-{i.month}</td>
                        <td className="p-3">{formatDate(i.due_date)}</td>
                        <td className="p-3 font-mono">{formatRp(i.amount)}</td>
                        <td className="p-3"><StatusBadge status={i.status} /></td>
                        <td className="p-3 font-mono text-[11px]">{paid ? formatDateTime(i.paid_at) : '-'}</td>
                        {isSuperAdmin && (
                          <td className="p-3">
                            {paid ? (
                              <button onClick={() => handleToggleInstallmentPaid(i)} className="px-3 py-1.5 rounded-lg bg-zinc-600 text-white text-[10px] font-bold">Batalkan</button>
                            ) : (
                              <button onClick={() => handleToggleInstallmentPaid(i)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1"><Check size={12} /> Sudah Dibayar</button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
      {financeSubTab === 'distribution' && (() => {
        const sp = calculateProfitSplit(simMargin, simInstallment, db.settings.profitSplit, simCoreEnabled);
        const fmtPct = n => `${Math.round((Number(n) || 0) * 100) / 100}%`;
        const boxes = [
          { label: `Founder (${fmtPct(sp.pct.founder)})`, value: sp.founder, color: 'text-[#D4AF37]' },
          { label: `Investor (${fmtPct(sp.pct.investor)})`, value: sp.investor, color: 'text-sky-400' },
          { label: `Core Team (${simCoreEnabled ? fmtPct(sp.pct.coreTeam) : 'Nonaktif'})`, value: sp.coreTeam, color: 'text-[#F5D061]' },
          { label: `Kas Perusahaan (${fmtPct(sp.pct.companyCash)})`, value: sp.companyCash, color: 'text-emerald-400' },
        ];
        return (
          <div className={`p-5 rounded-2xl ${card} space-y-4`}>
            <div className={`p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 ${dark ? 'bg-black/30' : 'bg-zinc-50'}`}>
              <span>Persentase aktif: Founder <strong>{fmtPct(sp.pct.founder)}</strong> • Investor <strong>{fmtPct(sp.pct.investor)}</strong> • Core Team <strong>{simCoreEnabled ? fmtPct(sp.pct.coreTeam) : '0%'}</strong> • Kas Perusahaan <strong>{fmtPct(sp.pct.companyCash)}</strong></span>
              <span className="font-mono text-[10px] opacity-70">Sumber: menu Atur Bagi Hasil</span>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={simCoreEnabled} onChange={e => setSimCoreEnabled(e.target.checked)} className="accent-[#D4AF37] w-4 h-4" />
              Aktifkan Core Team ({db.settings.profitSplit.coreTeam}% dari sisa profit — semua persentase mengikuti pengaturan)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-[11px] opacity-75">Margin</label><RupiahInput value={simMargin} onChange={setSimMargin} dark={dark} className={inputCls} /></div>
              <div><label className="text-[11px] opacity-75">Cicilan</label><RupiahInput value={simInstallment} onChange={setSimInstallment} dark={dark} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
              <div className={`p-3 rounded-xl ${dark ? 'bg-black/40' : 'bg-zinc-50'}`}>Sisa: <strong className="text-[#D4AF37] block">{formatRp(sp.remaining)}</strong></div>
              {boxes.map(b => (
                <div key={b.label} className={`p-3 rounded-xl ${dark ? 'bg-black/40' : 'bg-zinc-50'}`}>
                  <span className="block text-[10px] opacity-70">{b.label}</span>
                  <strong className={`block ${b.color}`}>{formatRp(b.value)}</strong>
                </div>
              ))}
            </div>
            {sp.isDeficit && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">
                Margin tidak cukup untuk cicilan. Defisit: {formatRp(sp.deficit)}
              </div>
            )}
          </div>
        );
      })()}
      {financeSubTab === 'split' && (
        <ProfitSplitEditor
          profitSplit={db.settings.profitSplit}
          defaultBase={Math.max(0, (Number(metrics?.margin) || 0))}
          isSuperAdmin={isSuperAdmin}
          onSave={handleSaveProfitSplit}
          dark={dark} card={card} subText={subText} inputCls={inputCls}
        />
      )}
    </div>
  );
}
