import { useContext } from 'react';
import { buildSeedDatabase } from '../data/seedDatabase.js';
import { exportJson } from '../lib/export.js';
import { formatDateTime } from '../lib/format.js';
import { AppContext } from '../context/AppContext.jsx';

export default function SystemPage() {
  const { dark, db, systemSubTab, setSystemSubTab, notify, updateDb, isSuperAdmin, perms, selfTests, canViewQc, card } = useContext(AppContext);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSystemSubTab('users')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${systemSubTab === 'users' ? 'bg-[#D4AF37] text-black' : card}`}>14 Akun</button>
        <button onClick={() => setSystemSubTab('roles')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${systemSubTab === 'roles' ? 'bg-[#D4AF37] text-black' : card}`}>Role & Permission Editor</button>
        <button onClick={() => setSystemSubTab('audit')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${systemSubTab === 'audit' ? 'bg-[#D4AF37] text-black' : card}`}>Audit Log</button>
        <button onClick={() => setSystemSubTab('backup')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${systemSubTab === 'backup' ? 'bg-[#D4AF37] text-black' : card}`}>Backup & Reset</button>
        {canViewQc && <button onClick={() => setSystemSubTab('selftest')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${systemSubTab === 'selftest' ? 'bg-[#D4AF37] text-black' : card}`}>Self-Test QC</button>}
      </div>

      {systemSubTab === 'users' && (
        <div className={`rounded-2xl overflow-hidden ${card}`}>
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-white/5' : 'bg-zinc-100'}><tr><th className="p-3">Username</th><th className="p-3">Nama</th><th className="p-3">Role</th><th className="p-3">Grup</th><th className="p-3">Ref Password</th></tr></thead>
            <tbody className="divide-y divide-white/5">{db.users.map(u => <tr key={u.id}><td className="p-3 font-mono font-bold text-[#D4AF37]">{u.username}</td><td className="p-3">{u.name}</td><td className="p-3 uppercase text-[10px]">{u.role}</td><td className="p-3">{u.seller_group || '-'}</td><td className="p-3 font-mono opacity-75">{u.demoPassRef}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {systemSubTab === 'roles' && (
        <div className={`p-5 rounded-2xl ${card} space-y-3`}>
          <h4 className="font-bold text-sm text-[#D4AF37]">Pengaturan Katalog Seller & Izin Granular</h4>
          {[
            ['regularOfficialOnly', 'Regular Seller = iBox & Bea Cukai Only (Strict RBAC Filter)'],
            ['coreAllCategories', 'Core Team = Semua 4 Kategori (iBox, Bea Cukai, Inter, WiFi Only)'],
            ['adminCanExport', 'Admin boleh Export CSV & Print PDF'],
            ['adminCanViewQc', 'Admin boleh melihat tab Self-Test QC'],
            ['sellerCanSubmitUnit', 'Seller boleh mengajukan unit baru (PENDING)'],
          ].map(([k, lbl]) => (
            <label key={k} className="flex items-center justify-between p-3 rounded-xl border border-white/10 text-xs cursor-pointer">
              <span className="font-semibold">{lbl}</span>
              <input type="checkbox" disabled={!isSuperAdmin} checked={!!perms[k]} onChange={e => updateDb(p => ({ ...p, permissions: { ...p.permissions, [k]: e.target.checked } }))} className="accent-[#D4AF37] w-4 h-4" />
            </label>
          ))}
        </div>
      )}

      {systemSubTab === 'audit' && (
        <div className={`rounded-2xl overflow-hidden ${card} max-h-96 overflow-y-auto ag-scroll`}>
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-white/5' : 'bg-zinc-100'}><tr><th className="p-3">Waktu</th><th className="p-3">User</th><th className="p-3">Aksi</th><th className="p-3">Detail</th></tr></thead>
            <tbody className="divide-y divide-white/5">{db.audit_logs.map(a => <tr key={a.id}><td className="p-3 font-mono">{formatDateTime(a.at)}</td><td className="p-3 font-bold text-[#D4AF37]">{a.user}</td><td className="p-3">{a.action}</td><td className="p-3">{a.detail}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {systemSubTab === 'backup' && isSuperAdmin && (
        <div className={`p-5 rounded-2xl ${card} flex flex-wrap gap-3`}>
          <button onClick={() => exportJson('AG_CELL_V9_1_BACKUP.json', db)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Download Backup JSON</button>
          <button onClick={async () => { const s = await buildSeedDatabase(); updateDb(s); notify('Demo v9.1 di-reset (Rp130jt exact).'); }} className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold">Reset Demo v9.1</button>
        </div>
      )}

      {systemSubTab === 'selftest' && canViewQc && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {selfTests.map((t, i) => (
            <div key={i} className={`p-4 rounded-2xl ${card} flex items-center justify-between gap-2`}>
              <div><div className="font-bold text-xs">{t.name}</div><div className="text-[11px] font-mono opacity-70">{t.detail}</div></div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${t.pass ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>{t.pass ? 'PASS' : 'FAIL'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
