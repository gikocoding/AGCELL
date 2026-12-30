import { useContext, useState, useMemo } from "react";
import { Check, Loader2 } from "lucide-react";
import { formatDate, formatDateTime, formatRp } from "../lib/format.js";
import { calculateProfitSplit } from "../lib/profitSplit.js";
import ProfitSplitEditor from "../components/modals/ProfitSplitEditor.jsx";
import RupiahInput from "../components/ui/RupiahInput.jsx";
import Select from "../components/ui/Select.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

const TABS = [
  ["overview", "Cash Flow"],
  ["installments", "Cicilan"],
  ["distribution", "Simulator"],
  ["split", "Atur Bagi Hasil"],
];
const fmtPct = (n) => `${Math.round((Number(n) || 0) * 100) / 100}%`;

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
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const panel = `min-w-0 rounded-xl ${card}`;
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;
  const label = `mb-1 block text-xs ${subText}`;
  const th = `whitespace-nowrap px-4 py-3 text-xs font-medium ${subText}`;
  const td = "whitespace-nowrap px-4 py-3";
  const set = (key) => (e) =>
    setTxForm((f) => ({ ...f, [key]: e.target.value }));
  const [cashTxSaving, setCashTxSaving] = useState(false);
  const [instLoading, setInstLoading] = useState({});

  const accountOptions = useMemo(
    () => db.cash_accounts.map((a) => ({ value: a.id, label: a.name })),
    [db.cash_accounts]
  );

  const submitCashTx = async (e) => {
    if (cashTxSaving) return;
    setCashTxSaving(true);
    try {
      await handleCreateCashTx(e);
    } finally {
      setCashTxSaving(false);
    }
  };

  const toggleInst = async (i) => {
    if (instLoading[i.month]) return;
    setInstLoading((prev) => ({ ...prev, [i.month]: true }));
    try {
      await handleToggleInstallmentPaid(i);
    } finally {
      setInstLoading((prev) => ({ ...prev, [i.month]: false }));
    }
  };

  const stats = (items) => (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      {items.map(([name, value, note]) => (
        <div key={name} className={`${panel} p-4`}>
          <dt className={`text-xs ${subText}`}>{name}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
          {note && <dd className={`text-xs ${subText}`}>{note}</dd>}
        </div>
      ))}
    </dl>
  );

  const renderOverview = () => {
    const accountName = (id) =>
      db.cash_accounts.find((a) => a.id === id)?.name || "-";
    const history = [...(db.cash_transactions || [])]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 20);
    return (
      <div className="space-y-4">
        {stats(
          db.cash_accounts.map((a) => [a.name, formatRp(a.balance), a.type]),
        )}
        {isSuperAdmin && (
          <form onSubmit={submitCashTx} className={`${panel} p-4`}>
            <h4 className="mb-3 text-sm font-semibold">Catat transaksi kas</h4>
            <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_2fr_auto]">
              <label htmlFor="cash-tx-type">
                <span className={label}>Jenis</span>
                <Select
                  id="cash-tx-type"
                  value={txForm.type}
                  onChange={(val) => setTxForm((f) => ({ ...f, type: val }))}
                  options={[
                    { value: "IN", label: "Uang masuk" },
                    { value: "OUT", label: "Uang keluar" },
                  ]}
                  dark={dark}
                  className="rounded-lg"
                />
              </label>
              <label htmlFor="cash-tx-account">
                <span className={label}>Akun</span>
                <Select
                  id="cash-tx-account"
                  value={txForm.account_id}
                  onChange={(val) =>
                    setTxForm((f) => ({ ...f, account_id: val }))
                  }
                  options={accountOptions}
                  dark={dark}
                  className="rounded-lg"
                />
              </label>
              <div>
                <span className={label}>Nominal</span>
                <RupiahInput
                  value={txForm.amount}
                  onChange={(v) => setTxForm((f) => ({ ...f, amount: v }))}
                  dark={dark}
                  className={inputCls}
                />
              </div>
              <label>
                <span className={label}>Keterangan</span>
                <input
                  value={txForm.note}
                  onChange={set("note")}
                  className={field}
                  placeholder="cth: pembelian unit terbaru"
                />
              </label>
              <button
                type="submit"
                disabled={cashTxSaving}
                className="h-10 rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-black disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {cashTxSaving && <Loader2 size={15} className="animate-spin" />}
                Simpan
              </button>
            </div>
          </form>
        )}
        <div className={panel}>
          <h4 className={`border-b p-4 text-sm font-semibold ${line}`}>
            Transaksi terbaru
          </h4>
          {history.length === 0 ? (
            <p className={`p-8 text-center text-sm ${subText}`}>
              Belum ada transaksi.
            </p>
          ) : (
            <div
              className={`max-h-96 divide-y overflow-y-auto ag-scroll ${divide}`}
            >
              {history.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${hover}`}
                >
                  <div className="min-w-0">
                    <div className="truncate" title={t.note || ""}>
                      {t.note || t.category}
                    </div>
                    <div className={`truncate text-xs ${subText}`}>
                      {formatDate(t.date)} · {accountName(t.account_id)}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${t.type === "IN" ? "text-emerald-500" : "text-red-400"}`}
                  >
                    {t.type === "IN" ? "+" : "-"}
                    {formatRp(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderInstallments = () => {
    const paidCount = db.installments.filter(
      (i) => i.status === "Sudah dibayar",
    ).length;
    const total = db.installments.reduce(
      (s, i) => s + (Number(i.amount) || 0),
      0,
    );
    return (
      <div className="space-y-4">
        {stats([
          ["Total cicilan", formatRp(total)],
          ["Sudah dibayar", formatRp(metrics.paidInst)],
          ["Belum dibayar", formatRp(metrics.remInst)],
          ["Progres", `${paidCount} dari ${db.installments.length} bulan`],
        ])}
        <div className={`${panel} max-h-[65vh] overflow-auto ag-scroll`}>
          <table className="w-full text-sm">
            <thead
              className={`sticky top-0 ${dark ? "bg-[#141416]" : "bg-white"}`}
            >
              <tr>
                <th className={`${th} text-left`}>Bulan</th>
                <th className={`${th} text-left`}>Jatuh tempo</th>
                <th className={`${th} text-right`}>Nominal</th>
                <th className={`${th} text-left`}>Status</th>
                <th className={`${th} text-left`}>Dibayar pada</th>
                {isSuperAdmin && <th className={`${th} text-right`}>Aksi</th>}
              </tr>
            </thead>
            <tbody className={`divide-y ${divide}`}>
              {db.installments.map((i) => {
                const paid = i.status === "Sudah dibayar";
                return (
                  <tr key={i.month} className={hover}>
                    <td className={`${td} font-semibold`}>Ke-{i.month}</td>
                    <td className={td}>{formatDate(i.due_date)}</td>
                    <td className={`${td} text-right tabular-nums`}>
                      {formatRp(i.amount)}
                    </td>
                    <td className={td}>
                      <StatusBadge status={i.status} />
                    </td>
                    <td className={`${td} text-xs ${subText}`}>
                      {paid ? formatDateTime(i.paid_at) : "-"}
                    </td>
                    {isSuperAdmin && (
                      <td className={`${td} text-right`}>
                        <button
                          type="button"
                          onClick={() => toggleInst(i)}
                          disabled={instLoading[i.month]}
                          className={`inline-flex h-8 w-32 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${line} ${hover} ${paid ? subText : ""} disabled:opacity-50`}
                        >
                          {instLoading[i.month] ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : paid ? (
                            "Batalkan"
                          ) : (
                            <>
                              <Check size={13} /> Tandai lunas
                            </>
                          )}
                        </button>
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
  };

  const renderSimulator = () => {
    const sp = calculateProfitSplit(
      simMargin,
      simInstallment,
      db.settings.profitSplit,
      simCoreEnabled,
    );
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
        <div className={`${panel} space-y-4 p-4`}>
          <h4 className="text-sm font-semibold">Simulator</h4>
          <div>
            <span className={label}>Margin</span>
            <RupiahInput
              value={simMargin}
              onChange={setSimMargin}
              dark={dark}
              className={inputCls}
            />
          </div>
          <div>
            <span className={label}>Cicilan</span>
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
            Aktifkan Core Team ({db.settings.profitSplit.coreTeam}% dari sisa
            profit)
          </label>
          <p className={`text-xs ${subText}`}>
            Persentase diambil dari menu Atur Bagi Hasil.
          </p>
        </div>
        <div className={`${panel} p-4`}>
          <p className={`text-xs ${subText}`}>Sisa setelah cicilan</p>
          <p className="mb-3 mt-1 text-3xl font-semibold tabular-nums">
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
              Margin tidak cukup untuk cicilan. Defisit: {formatRp(sp.deficit)}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className={`flex gap-5 overflow-x-auto border-b ${line}`}>
        {TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFinanceSubTab(id)}
            aria-pressed={financeSubTab === id}
            className={`h-10 shrink-0 border-b-2 text-sm ${financeSubTab === id ? "border-[#D4AF37] font-semibold" : `border-transparent ${subText}`}`}
          >
            {name}
          </button>
        ))}
      </div>
      {financeSubTab === "overview" && renderOverview()}
      {financeSubTab === "installments" && renderInstallments()}
      {financeSubTab === "distribution" && renderSimulator()}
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
