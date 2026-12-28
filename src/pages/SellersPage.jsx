import { useContext } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import { formatRp, formatRpCompact } from '../lib/format.js';
import { AppContext } from '../context/AppContext.jsx';

export default function SellersPage() {
  const { dark, sellerSubTab, setSellerSubTab, sellerStats, card, subText } = useContext(AppContext);
  const list = sellerSubTab === 'regular' ? sellerStats.filter(s => s.seller_group === 'Regular Seller') : sellerSubTab === 'core' ? sellerStats.filter(s => s.seller_group === 'Core Team') : sellerStats;
  const sumTeam = (arr) => {
    const margin = arr.reduce((s, x) => s + x.margin, 0);
    const spread = arr.reduce((s, x) => s + x.spread, 0);
    const target = arr.reduce((s, x) => s + (x.target_margin || 0), 0);
    return {
      sellers: arr.length,
      units: arr.reduce((s, x) => s + x.unitCount, 0),
      margin, spread, target,
      total: margin + spread,
      pct: target > 0 ? Math.round((margin / target) * 100) : 0,
    };
  };
  const teamCards = [
    { key: 'regular', label: 'Regular Seller', emoji: '', data: sumTeam(sellerStats.filter(s => s.seller_group === 'Regular Seller')), color: 'text-emerald-400' },
    { key: 'core', label: 'Core Team', data: sumTeam(sellerStats.filter(s => s.seller_group === 'Core Team')), color: 'text-[#F5D061]' },
    { key: 'all', label: 'Consolidated (Semua Tim)', data: sumTeam(sellerStats), color: 'text-sky-400' },
  ];
  const PIE_COLORS = ['#D4AF37', '#38BDF8', '#A855F7', '#34D399', '#F472B6', '#FBBF24', '#60A5FA', '#FB7185', '#2DD4BF', '#C084FC', '#F59E0B', '#4ADE80'];
  const pieData = list
    .map(s => ({ name: s.name, value: Math.max(0, s.margin + s.spread), margin: s.margin, spread: s.spread }))
    .filter(x => x.value > 0);
  const totalContribution = pieData.reduce((s, x) => s + x.value, 0);
  const tabCounts = {
    regular: sellerStats.filter(s => s.seller_group === 'Regular Seller').length,
    core: sellerStats.filter(s => s.seller_group === 'Core Team').length,
    consolidated: sellerStats.length,
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {teamCards.map(tc => (
          <div key={tc.key} className={`p-4 rounded-2xl ${card} space-y-2`}>
            <div className="flex items-center justify-between">
              <h4 className={`font-black text-sm ${tc.color}`}>{tc.label}</h4>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${dark ? 'bg-white/10' : 'bg-zinc-100'}`}>{tc.data.sellers} seller • {tc.data.units} unit</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className={`p-2.5 rounded-xl ${dark ? 'bg-black/30' : 'bg-zinc-50'}`}>
                <div className={subText}>Margin Toko</div>
                <div className="font-black text-sm text-[#D4AF37] mt-0.5">{formatRp(tc.data.margin)}</div>
              </div>
              <div className={`p-2.5 rounded-xl ${dark ? 'bg-black/30' : 'bg-zinc-50'}`}>
                <div className={subText}>Cuan Seller</div>
                <div className="font-black text-sm text-emerald-400 mt-0.5">{formatRp(tc.data.spread)}</div>
              </div>
              <div className={`p-2.5 rounded-xl ${dark ? 'bg-black/30' : 'bg-zinc-50'}`}>
                <div className={subText}>Total Kontribusi</div>
                <div className="font-black text-sm text-sky-400 mt-0.5">{formatRp(tc.data.total)}</div>
              </div>
              <div className={`p-2.5 rounded-xl ${dark ? 'bg-black/30' : 'bg-zinc-50'}`}>
                <div className={subText}>Capaian Target</div>
                <div className="font-black text-sm mt-0.5">{tc.data.target > 0 ? `${tc.data.pct}%` : '-'}</div>
                <div className={`text-[10px] ${subText}`}>Target {formatRp(tc.data.target)}</div>
              </div>
            </div>
            <div className={`h-1.5 rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-zinc-200'}`}>
              <div className="h-full bg-gradient-to-r from-[#CFA856] to-[#F5D061]" style={{ width: `${Math.min(100, Math.max(0, tc.data.pct))}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {[['regular', `Regular Seller (${tabCounts.regular})`], ['core', `Core Team (${tabCounts.core})`], ['consolidated', `Consolidated (${tabCounts.consolidated})`]].map(([id, lbl]) => (
          <button key={id} onClick={() => setSellerSubTab(id)} className={`px-4 py-2 rounded-xl text-xs font-bold ${sellerSubTab === id ? 'bg-[#D4AF37] text-black' : card}`}>{lbl}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`p-5 rounded-2xl ${card}`}>
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-bold text-sm">Analitik Margin & Cuan per Seller</h4>
            <span className={`text-[10px] ${subText}`}>Margin Toko • Cuan Seller • Target</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={list}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? 'rgba(255,255,255,0.08)' : '#e5e7eb'} />
                <XAxis dataKey="name" stroke={dark ? '#a1a1aa' : '#52525b'} fontSize={11} />
                <YAxis tickFormatter={formatRpCompact} stroke={dark ? '#a1a1aa' : '#52525b'} fontSize={10} />
                <Tooltip formatter={v => formatRp(v)} contentStyle={{ backgroundColor: dark ? '#141416' : '#fff', borderColor: '#D4AF37', borderRadius: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="margin" name="Margin Toko" fill="#D4AF37" radius={[8, 8, 0, 0]} />
                <Bar dataKey="spread" name="Cuan Seller" fill="#38BDF8" radius={[8, 8, 0, 0]} />
                <Bar dataKey="target_margin" name="Target" fill={dark ? '#3f3f46' : '#cbd5e1'} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-5 rounded-2xl ${card}`}>
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-bold text-sm">Kontribusi Margin & Cuan per Seller</h4>
            <span className={`text-[10px] ${subText}`}>Total {formatRp(totalContribution)}</span>
          </div>
          <div className="h-72">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={92} paddingAngle={2} label={({ percent }) => `${Math.round((percent || 0) * 100)}%`} labelLine={false}>
                    {pieData.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={v => formatRp(v)} contentStyle={{ backgroundColor: dark ? '#141416' : '#fff', borderColor: '#D4AF37', borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className={`h-full flex items-center justify-center text-xs ${subText}`}>Belum ada data penjualan.</div>}
          </div>
        </div>
      </div>

      <div className={`rounded-2xl overflow-hidden ${card}`}>
        <div className="overflow-x-auto ag-scroll">
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-white/5 text-zinc-400' : 'bg-zinc-100'}><tr><th className="p-3">Seller</th><th className="p-3">Grup</th><th className="p-3">Unit Terjual</th><th className="p-3">Margin Toko</th><th className="p-3">Cuan Seller</th><th className="p-3">Total Kontribusi</th><th className="p-3">Target Margin</th><th className="p-3">Capaian</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {list.map(s => (
                <tr key={s.id}>
                  <td className="p-3 font-bold">{s.name}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.seller_group === 'Core Team' ? 'bg-[#CFA856]/20 text-[#F5D061]' : 'bg-emerald-500/20 text-emerald-400'}`}>{s.seller_group}</span></td>
                  <td className="p-3">{s.unitCount}</td>
                  <td className="p-3 font-semibold text-[#D4AF37]">{formatRp(s.margin)}</td>
                  <td className="p-3 font-semibold text-emerald-400">{formatRp(s.spread)}</td>
                  <td className="p-3 font-semibold text-sky-400">{formatRp(s.margin + s.spread)}</td>
                  <td className="p-3">{formatRp(s.target_margin)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-16 h-1.5 rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-zinc-200'}`}>
                        <div className="h-full bg-gradient-to-r from-[#CFA856] to-[#F5D061]" style={{ width: `${Math.min(100, Math.max(0, s.pct))}%` }} />
                      </div>
                      <span className="font-bold">{s.target_margin > 0 ? `${s.pct}%` : '-'}</span>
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
