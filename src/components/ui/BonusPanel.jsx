import { useContext, useEffect, useState } from "react";
import { AppContext } from "../../context/AppContext.jsx";
import { bonusAPI, reportsAPI } from "../../services/api.js";
import { getApiErrorMessage } from "../../lib/backendAdapters.js";
import { formatRp } from "../../lib/format.js";
import RupiahInput from "../ui/RupiahInput.jsx";
import LoadingSpinner from "../ui/LoadingSpinner.jsx";
import ErrorState from "../ui/ErrorState.jsx";
import EmptyState from "../ui/EmptyState.jsx";

export default function BonusPanel() {
  const { db, dark, card, subText, inputCls, isSuperAdmin, notify } =
    useContext(AppContext);
  const [month, setMonth] = useState(() =>
    new Date().toLocaleDateString("en-CA").slice(0, 7),
  );
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!month) return;
    let active = true;
    setRows(null);
    setError("");
    const [y, m] = month.split("-").map(Number);
    const params = {
      start_date: `${month}-01`,
      end_date: `${month}-${new Date(y, m, 0).getDate()}`,
    };

    Promise.all([
      reportsAPI.getReport("seller_performance", params),
      bonusAPI.list(month),
    ])
      .then(([perf, bonuses]) => {
        if (!active) return;
        setRows(
          db.users
            .filter((u) => u.role === "seller")
            .map((u) => {
              const p = perf.find((x) =>
                x.seller_id ? x.seller_id === u.id : x.seller_name === u.name,
              );
              const saved = bonuses.find((b) => b.seller_id === u.id);
              return {
                id: u.id,
                name: u.name,
                sold: p?.total_sales || 0,
                margin: Number(p?.total_profit) || 0,
                amount: Number(saved?.amount) || 0,
              };
            }),
        );
      })
      .catch(
        (err) =>
          active && setError(getApiErrorMessage(err, "Gagal memuat bonus.")),
      );
    return () => {
      active = false;
    };
  }, [month, db.users, retry]);

  const setAmount = (id, amount) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, amount } : r)));

  const save = async (row) => {
    setSavingId(row.id);
    try {
      await bonusAPI.save({
        month,
        seller_id: row.id,
        amount: Number(row.amount) || 0,
      });
      notify(`Bonus ${row.name} disimpan.`);
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal menyimpan bonus."), "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <input
        type="month"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        aria-label="Bulan"
        className={`h-10 rounded-lg px-3 text-sm outline-none ${inputCls}`}
      />
      <div className={`overflow-x-auto rounded-xl ${card}`}>
        {error ? (
          <ErrorState message={error} onRetry={() => setRetry((n) => n + 1)} />
        ) : !rows ? (
          <LoadingSpinner label="Memuat..." />
        ) : rows.length === 0 ? (
          <EmptyState message="Belum ada seller." />
        ) : (
          <table className="w-full min-w-[640px] text-sm text-left">
            <thead>
              <tr className={`text-xs ${subText}`}>
                {["Seller", "Unit Terjual", "Margin Toko", "Bonus", ""].map(
                  (h, i) => (
                    <th key={i} className="p-3">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-semibold">{r.name}</td>
                  <td className="p-3">{r.sold}</td>
                  <td className="p-3 tabular-nums">{formatRp(r.margin)}</td>
                  <td className="p-3">
                    {isSuperAdmin ? (
                      <RupiahInput
                        value={r.amount}
                        onChange={(v) => setAmount(r.id, v)}
                        dark={dark}
                        className={inputCls}
                      />
                    ) : (
                      formatRp(r.amount)
                    )}
                  </td>
                  <td className="p-3">
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => save(r)}
                        disabled={savingId !== null}
                        className="h-9 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-black disabled:opacity-50"
                      >
                        {savingId === r.id ? "Menyimpan..." : "Simpan"}
                      </button>
                    )}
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
