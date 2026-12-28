import { useContext } from 'react';
import { formatRp } from '../lib/format.js';
import { apiService } from '../services/apiService.js';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function SellerHistoryPage() {
  const { dark, db, user, card, subText } = useContext(AppContext);
  return (
    <div className="space-y-4">
      {(() => {
        const mine = apiService.getSalesForUser(user, db.sales);
        const mySpread = mine.reduce((s, x) => s + (x.seller_spread || 0), 0);
        return (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-xs ${subText}`}>Transaksi Saya</div><div className="text-xl font-black mt-1">{mine.length}</div></div>
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-xs ${subText}`}>Cuan Seller Saya</div><div className="text-xl font-black text-emerald-400 mt-1">{formatRp(mySpread)}</div></div>
              <div className={`p-4 rounded-2xl ${card}`}><div className={`text-xs ${subText}`}>Grup Akses</div><div className="text-sm font-black text-[#D4AF37] mt-1">{user.seller_group}</div></div>
            </div>
            <div className={`rounded-2xl overflow-hidden ${card}`}>
              <table className="w-full text-xs text-left">
                <thead className={dark ? 'bg-white/5' : 'bg-zinc-100'}><tr><th className="p-3">Invoice</th><th className="p-3">Unit</th><th className="p-3">Harga Jual</th><th className="p-3">Setor</th><th className="p-3">Cuan Saya</th><th className="p-3">Status</th></tr></thead>
                <tbody className="divide-y divide-white/5">
                  {mine.map(s => (
                    <tr key={s.id}><td className="p-3 font-mono font-bold text-[#D4AF37]">{s.invoice}</td><td className="p-3">{s.model} ({s.category})</td><td className="p-3">{formatRp(s.actual_selling_price)}</td><td className="p-3">{formatRp(s.official_setor)}</td><td className="p-3 font-bold text-emerald-400">{formatRp(s.seller_spread)}</td><td className="p-3"><StatusBadge status={s.status} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        );
      })()}
    </div>
  );
}
