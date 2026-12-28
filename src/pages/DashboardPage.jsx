import { useContext } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import { formatRp, formatRpCompact } from '../lib/format.js';
import { AppContext } from '../context/AppContext.jsx';

export default function DashboardPage() {
  const { dark, db, metrics, card, subText } = useContext(AppContext);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          ['Total Aset', formatRp(metrics.totalEquity), 'text-[#D4AF37]'],
          ['Kas Operasional (BANK+CASH)', formatRp(metrics.opCash), 'text-emerald-400'],
          ['Modal Stok Aktif', formatRp(metrics.activeStockModal), 'text-sky-400'],
          ['Dana Cadangan', formatRp(metrics.resCash), 'text-purple-400'],
          ['Omzet Setor', formatRp(metrics.revenue), 'text-emerald-400'],
          ['Margin Toko', formatRp(metrics.margin), 'text-[#F5D061]'],
          ['HPP Terjual', formatRp(metrics.hpp)],
          ['Core Team Margin', formatRp(metrics.coreMargin), 'text-[#D4AF37]'],
          ['Regular Seller Margin', formatRp(metrics.regMargin), 'text-sky-400'],
          ['Total Unit', metrics.totalUnits],
          ['AVAILABLE', metrics.available, 'text-emerald-400'],
          ['PENDING', metrics.pending, 'text-amber-400'],
          ['SOLD', metrics.sold],
          ['GARANSI', metrics.garansi, 'text-sky-400'],
          ['RETURN', metrics.returned, 'text-red-400'],
          ['Cicilan Dibayar', formatRp(metrics.paidInst)],
          ['Sisa Cicilan', formatRp(metrics.remInst), 'text-amber-400'],
          ['Mode Database', db.isDemoMode ? 'DEMO' : 'LIVE', 'text-[#D4AF37]'],
        ].map(([label, val, c], i) => (
          <div key={i} className={`p-3.5 rounded-2xl ${card}`}>
            <div className={`text-[10px] uppercase ${subText}`}>{label}</div>
            <div className={`text-sm font-black mt-1 truncate ${c || ''}`}>{val}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`p-5 rounded-2xl ${card}`}>
          <h4 className="font-bold text-sm mb-3">Komposisi Aset ({formatRp(metrics.totalEquity)})</h4>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[
                  { name: 'Kas Operasional', value: metrics.opCash },
                  { name: 'Modal Stok Aktif', value: metrics.activeStockModal },
                  { name: 'Dana Cadangan', value: metrics.resCash },
                ]} dataKey="value" innerRadius={50} outerRadius={80}>
                  <Cell fill="#D4AF37" /><Cell fill="#38BDF8" /><Cell fill="#A855F7" />
                </Pie>
                <Tooltip formatter={v => formatRp(v)} contentStyle={{ backgroundColor: dark ? '#141416' : '#fff', borderColor: '#D4AF37', borderRadius: 12 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className={`p-5 rounded-2xl ${card}`}>
          <h4 className="font-bold text-sm mb-3">Core Team vs Regular Seller</h4>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Core Team (4)', margin: metrics.coreMargin, target: 16000000 },
                { name: 'Regular (8)', margin: metrics.regMargin, target: 14000000 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? 'rgba(255,255,255,0.08)' : '#e5e7eb'} />
                <XAxis dataKey="name" stroke={dark ? '#a1a1aa' : '#52525b'} fontSize={11} />
                <YAxis tickFormatter={formatRpCompact} stroke={dark ? '#a1a1aa' : '#52525b'} fontSize={10} />
                <Tooltip formatter={v => formatRp(v)} contentStyle={{ backgroundColor: dark ? '#141416' : '#fff', borderColor: '#D4AF37', borderRadius: 12 }} />
                <Bar dataKey="margin" name="Realisasi" fill="#D4AF37" radius={[8, 8, 0, 0]} />
                <Bar dataKey="target" name="Target" fill={dark ? '#3f3f46' : '#cbd5e1'} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
