import { useContext } from "react";
import { Check } from "lucide-react";
import { formatDate, formatDateTime, formatRp } from "../lib/format.js";
import { calculateProfitSplit } from "../lib/profitSplit.js";
import ProfitSplitEditor from "../components/modals/ProfitSplitEditor.jsx";
import RupiahInput from "../components/ui/RupiahInput.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

export default function FinancePage() {
  const {
    dark,
    db,
    financeSubTab,
    setFinanceSubTab,
    simMargin,
    setSimMargin,
    simInstallment,
    setSimInstallment,
    simCoreEnabled,
    setSimCoreEnabled,
    txForm,
    setTxForm,
    isSuperAdmin,
    metrics,
    card,
    subText,
    inputCls,
    handleToggleInstallmentPaid,
    handleSaveProfitSplit,
    handleCreateCashTx,
  } = useContext(AppContext);
  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const panel = `rounded-xl ${card}`;
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;

  // Satu panel dengan beberapa angka berjajar
  const stats = (items) => (
    <dl className={`${panel} grid sm:grid-cols-2 lg:flex`}>
      {items.map(([name, value]) => (
        <div key={name} className="min-w-0 flex-1 p-5">
          <dt className={`text-sm ${subText}`}>{name}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="space-y-4">
      <div
        className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border p-1 ${line}`}
      >
        {[
          ["overview", "Cash Flow"],
          ["installments", "Cicilan 24 Bln"],
          ["distribution", "Bagi Hasil & Simulator"],
          ["split", "Atur Bagi Hasil"],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFinanceSubTab(id)}
            aria-pressed={financeSubTab === id}
            className={`h-8 shrink-0 rounded-md px-3 text-sm font-medium ${financeSubTab === id ? "bg-[#D4AF37] text-black" : subText}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {financeSubTab === "overview" && (
        <div className="space-y-4">
          {stats(
            db.cash_accounts.map((a) => [
              `${a.name} (${a.type})`,
              formatRp(a.balance),
            ]),
          )}
          {isSuperAdmin && (
            <form onSubmit={handleCreateCashTx} className={`${panel} p-5`}>
              <h4 className="mb-3 text-sm font-semibold">
                Catat transaksi kas
              </h4>
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <select
                  aria-label="Jenis"
                  value={txForm.type}
                  onChange={(e) =>
                    setTxForm((f) => ({ ...f, type: e.target.value }))
                  }
                  className={field}
                >
                  <option value="IN">IN</option>
                  <option value="OUT">OUT</option>
                </select>
                <select
                  aria-label="Akun"
                  value={txForm.account_id}
                  onChange={(e) =>
                    setTxForm((f) => ({ ...f, account_id: e.target.value }))
                  }
                  className={field}
                >
                  {db.cash_accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <RupiahInput
                  value={txForm.amount}
                  onChange={(v) => setTxForm((f) => ({ ...f, amount: v }))}
                  dark={dark}
                  className={inputCls}
                />
                <input
                  value={txForm.note}
                  onChange={(e) =>
                    setTxForm((f) => ({ ...f, note: e.target.value }))
                  }
                  placeholder="Keterangan"
                  className={field}
                />
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#D4AF37] text-sm font-semibold text-black"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {financeSubTab === "installments" &&
        (() => {
          const paidCount = db.installments.filter(
            (i) => i.status === "Sudah dibayar",
          ).length;
          const totalInstall = db.installments.reduce(
            (s, i) => s + (Number(i.amount) || 0),
            0,
          );
          return (
            <div className="space-y-3">
              {stats([
                ["Total Cicilan", formatRp(totalInstall)],
                ["Sudah Dibayar", formatRp(metrics.paidInst)],
                ["Belum Dibayar", formatRp(metrics.remInst)],
                ["Progress", `${paidCount} / ${db.installments.length} bulan`],
              ])}
              <div
                className={`rounded-2xl overflow-hidden ${card} max-h-[28rem] overflow-y-auto ag-scroll`}
              >
                <table className="w-full text-xs text-left">
                  <thead
                    className={`sticky top-0 ${dark ? "bg-[#141416]" : "bg-white"}`}
                  >
                    <tr>
                      <th className="p-3">Bulan</th>
                      <th className="p-3">Jatuh Tempo</th>
                      <th className="p-3">Nominal</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Tanggal Bayar</th>
                      {isSuperAdmin && <th className="p-3">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {db.installments.map((i) => {
                      const paid = i.status === "Sudah dibayar";
                      return (
                        <tr key={i.month}>
                          <td className="p-3 font-bold">Ke-{i.month}</td>
                          <td className="p-3">{formatDate(i.due_date)}</td>
                          <td className="p-3 font-mono">
                            {formatRp(i.amount)}
                          </td>
                          <td className="p-3">
                            <StatusBadge status={i.status} />
                          </td>
                          <td className="p-3 font-mono text-[11px]">
                            {paid ? formatDateTime(i.paid_at) : "-"}
                          </td>
                          {isSuperAdmin && (
                            <td className="p-3">
                              {paid ? (
                                <button
                                  onClick={() => handleToggleInstallmentPaid(i)}
                                  className="px-3 py-1.5 rounded-lg bg-zinc-600 text-white text-[10px] font-bold"
                                >
                                  Batalkan
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleInstallmentPaid(i)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1"
                                >
                                  <Check size={12} /> Sudah Dibayar
                                </button>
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

      {financeSubTab === "distribution" &&
        (() => {
          const sp = calculateProfitSplit(
            simMargin,
            simInstallment,
            db.settings.profitSplit,
            simCoreEnabled,
          );
          const fmtPct = (n) => `${Math.round((Number(n) || 0) * 100) / 100}%`;
          const rows = [
            [`Founder (${fmtPct(sp.pct.founder)})`, sp.founder],
            [`Investor (${fmtPct(sp.pct.investor)})`, sp.investor],
            [
              `Core Team (${simCoreEnabled ? fmtPct(sp.pct.coreTeam) : "Nonaktif"})`,
              sp.coreTeam,
            ],
            [`Kas Perusahaan (${fmtPct(sp.pct.companyCash)})`, sp.companyCash],
          ];
          return (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <div className={`${panel} space-y-4 p-5`}>
                <h4 className="text-sm font-semibold">Simulator</h4>
                <div>
                  <label className={`mb-1 block text-xs ${subText}`}>
                    Margin
                  </label>
                  <RupiahInput
                    value={simMargin}
                    onChange={setSimMargin}
                    dark={dark}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs ${subText}`}>
                    Cicilan
                  </label>
                  <RupiahInput
                    value={simInstallment}
                    onChange={setSimInstallment}
                    dark={dark}
                    className={inputCls}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={simCoreEnabled}
                    onChange={(e) => setSimCoreEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  Aktifkan Core Team ({db.settings.profitSplit.coreTeam}% dari
                  sisa profit)
                </label>
                <p className={`text-xs ${subText}`}>
                  Persentase diambil dari menu Atur Bagi Hasil.
                </p>
              </div>
              <div className={`${panel} p-5`}>
                <p className={`text-sm ${subText}`}>Sisa setelah cicilan</p>
                <p className="mb-4 mt-1 text-3xl font-semibold tabular-nums">
                  {formatRp(sp.remaining)}
                </p>
                <dl className={`divide-y border-t ${line} ${divide}`}>
                  {rows.map(([name, value]) => (
                    <div
                      key={name}
                      className="flex justify-between gap-3 py-3 text-sm"
                    >
                      <dt className={subText}>{name}</dt>
                      <dd className="font-semibold tabular-nums">
                        {formatRp(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
                {sp.isDeficit && (
                  <p className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                    Margin tidak cukup untuk cicilan. Defisit:{" "}
                    {formatRp(sp.deficit)}
                  </p>
                )}
              </div>
            </div>
          );
        })()}

      {financeSubTab === "split" && (
        <ProfitSplitEditor
          profitSplit={db.settings.profitSplit}
          defaultBase={Math.max(0, Number(metrics?.margin) || 0)}
          isSuperAdmin={isSuperAdmin}
          onSave={handleSaveProfitSplit}
          dark={dark}
          card={card}
          subText={subText}
          inputCls={inputCls}
        />
      )}
    </div>
  );
}
