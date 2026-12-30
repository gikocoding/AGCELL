import { useContext, useState } from "react";
import { Edit3, Eye, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { formatDate, formatRp } from "../lib/format.js";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

export default function PurchasingPage() {
  const {
    dark,
    db,
    setPurchaseModal,
    setPurchaseDetailModal,
    card,
    subText,
    inputCls,
    handleDeletePurchase,
  } = useContext(AppContext);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (p) => {
    if (deletingId) return;
    setDeletingId(p.id);
    try {
      await handleDeletePurchase(p);
    } finally {
      setDeletingId(null);
    }
  };

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const th = `whitespace-nowrap px-4 py-3 text-xs font-medium ${subText}`;
  const td = "whitespace-nowrap px-4 py-3";
  const icon = `flex h-9 w-9 items-center justify-center rounded-lg ${hover}`;

  const q = query.trim().toLowerCase();
  const rows = db.purchases.filter(
    (p) =>
      !q ||
      `${p.code} ${p.supplier_name} ${p.note || ""}`.toLowerCase().includes(q),
  );
  const sum = (key) =>
    db.purchases.reduce((s, p) => s + (Number(p[key]) || 0), 0);
  const stats = [
    ["Purchase order", db.purchases.length],
    ["Total pembelian", formatRp(sum("total_cost"))],
    ["Total hutang", formatRp(sum("payable"))],
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map(([name, value]) => (
          <div key={name} className={`min-w-0 rounded-xl p-4 ${card}`}>
            <dt className={`text-xs ${subText}`}>{name}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className={`absolute left-3 top-1/2 -translate-y-1/2 ${subText}`}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari PO"
            placeholder="Cari kode, supplier, catatan"
            className={`h-10 w-full rounded-lg pl-9 pr-3 text-sm outline-none ${inputCls}`}
          />
        </div>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setPurchaseModal({ item: null })}
          className="flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-sm font-semibold text-black"
        >
          <Plus size={15} /> Tambah PO
        </button>
      </div>

      <div className={`overflow-x-auto ag-scroll rounded-xl ${card}`}>
        <table className="w-full text-sm">
          <thead className={`border-b ${line}`}>
            <tr>
              <th className={`${th} text-left`}>Purchase order</th>
              <th className={`${th} text-left`}>Supplier</th>
              <th className={`${th} text-right`}>Unit</th>
              <th className={`${th} text-right`}>Total</th>
              <th className={`${th} text-right`}>Hutang</th>
              <th className={`${th} text-left`}>Status</th>
              <th className={`${th} text-left`}>Catatan</th>
              <th className={`${th} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${divide}`}>
            {rows.map((p) => (
              <tr key={p.id} className={hover}>
                <td className={td}>
                  <div className="font-mono font-semibold">{p.code}</div>
                  <div className={`text-xs ${subText}`}>
                    {formatDate(p.date)}
                  </div>
                </td>
                <td className={td}>{p.supplier_name}</td>
                <td className={`${td} text-right tabular-nums`}>
                  {p.unit_count}
                </td>
                <td className={`${td} text-right font-semibold tabular-nums`}>
                  {formatRp(p.total_cost)}
                </td>
                <td
                  className={`${td} text-right tabular-nums ${Number(p.payable) > 0 ? "text-amber-500" : subText}`}
                >
                  {formatRp(p.payable || 0)}
                </td>
                <td className={td}>
                  <StatusBadge status={p.status} />
                </td>
                <td className="px-4 py-3">
                  <div
                    className={`max-w-[14rem] truncate ${subText}`}
                    title={p.note || ""}
                  >
                    {p.note || "-"}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setPurchaseDetailModal({ purchase: p })}
                      className={icon}
                      title="Detail & kelola unit"
                      aria-label={`Detail ${p.code}`}
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPurchaseModal({ item: p })}
                      className={icon}
                      title="Edit PO"
                      aria-label={`Edit ${p.code}`}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      disabled={deletingId === p.id}
                      className={`${icon} hover:text-red-400 disabled:opacity-50`}
                      title="Hapus PO"
                      aria-label={`Hapus ${p.code}`}
                    >
                      {deletingId === p.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className={`p-8 text-center text-sm ${subText}`}>
            {q ? "Nggak ada yang cocok." : "Belum ada Purchase Order."}
          </p>
        )}
      </div>
    </div>
  );
}
