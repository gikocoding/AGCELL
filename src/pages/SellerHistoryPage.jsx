import { useContext } from "react";
import { formatRp, formatDateTime } from "../lib/format.js";
import { apiService } from "../services/apiService.js";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

export default function SellerHistoryPage() {
  const { dark, db, user, card, subText } = useContext(AppContext);
  const mine = apiService.getSalesForUser(user, db.sales);
  const sumSpread = (status) =>
    mine
      .filter((s) => s.status === status)
      .reduce((total, s) => total + (s.seller_spread || 0), 0);

  const stats = [
    ["Transaksi Saya", mine.length, "text-xl"],
    [
      "Cuan Seller Saya",
      formatRp(sumSpread("VERIFIED")),
      "text-xl text-emerald-400",
    ],
    [
      "Menunggu Verifikasi",
      formatRp(sumSpread("PENDING")),
      "text-xl text-amber-400",
    ],
    ["Grup Akses", user.seller_group, "text-sm text-[#D4AF37]"],
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(([label, value, cls]) => (
          <div key={label} className={`p-4 rounded-2xl ${card}`}>
            <div className={`text-xs ${subText}`}>{label}</div>
            <div className={`font-black mt-1 ${cls}`}>{value}</div>
          </div>
        ))}
      </div>
      <div className={`rounded-2xl overflow-x-auto ${card}`}>
        {mine.length === 0 ? (
          <p className={`p-8 text-center text-sm ${subText}`}>
            Belum ada transaksi.
          </p>
        ) : (
          <table className="w-full min-w-[720px] text-xs text-left">
            <thead className={dark ? "bg-white/5" : "bg-zinc-100"}>
              <tr>
                {[
                  "Tanggal",
                  "Invoice",
                  "Unit",
                  "Harga Jual",
                  "Setor",
                  "Cuan Saya",
                  "Status",
                ].map((h) => (
                  <th key={h} className="p-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {mine.map((s) => (
                <tr key={s.id}>
                  <td className="p-3 whitespace-nowrap">
                    {s.created_at ? formatDateTime(s.created_at) : "-"}
                  </td>
                  <td className="p-3 font-mono font-bold text-[#D4AF37]">
                    {s.invoice}
                  </td>
                  <td className="p-3">
                    {s.model} ({s.category})
                  </td>
                  <td className="p-3">{formatRp(s.actual_selling_price)}</td>
                  <td className="p-3">{formatRp(s.official_setor)}</td>
                  <td className="p-3 font-bold text-emerald-400">
                    {formatRp(s.seller_spread)}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
