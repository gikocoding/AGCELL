import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  DEFAULT_PROFIT_SPLIT,
  normalizeProfitSplit,
} from "../../lib/profitSplit.js";
import { formatRp } from "../../lib/format.js";
import RupiahInput from "../ui/RupiahInput.jsx";

export default function ProfitSplitEditor({
  profitSplit,
  defaultBase,
  isSuperAdmin,
  onSave,
  dark,
  card,
  subText,
  inputCls,
}) {
  const parts = [
    { key: "founder", label: "Founder" },
    { key: "investor", label: "Investor" },
    { key: "coreTeam", label: "Core Team" },
    { key: "companyCash", label: "Kas Perusahaan" },
  ];
  const mapParts = (fn) =>
    Object.fromEntries(parts.map((p) => [p.key, fn(p.key)]));
  const initSplit = normalizeProfitSplit(profitSplit);
  const initBase =
    Number(defaultBase) > 0 ? Math.round(Number(defaultBase)) : 10000000;
  const toNominal = (p, b) =>
    mapParts((k) => Math.round(((Number(p[k]) || 0) * b) / 100));
  const toPct = (n, b) =>
    mapParts((k) => (b > 0 ? ((Number(n[k]) || 0) / b) * 100 : 0));

  const [mode, setMode] = useState("percent");
  const [pct, setPct] = useState(initSplit);
  const [base, setBase] = useState(initBase);
  const [nominal, setNominal] = useState(() => toNominal(initSplit, initBase));
  const [saving, setSaving] = useState(false);

  const effectivePct = mode === "percent" ? pct : toPct(nominal, base);
  const effectiveNominal = mode === "percent" ? toNominal(pct, base) : nominal;
  const pctTotal = parts.reduce(
    (s, p) => s + (Number(effectivePct[p.key]) || 0),
    0,
  );
  const nominalTotal = parts.reduce(
    (s, p) => s + (Number(effectiveNominal[p.key]) || 0),
    0,
  );
  const isValid =
    mode === "percent"
      ? Math.abs(pctTotal - 100) < 0.1
      : base > 0 && Math.abs(nominalTotal - base) <= 1;

  const switchMode = (next) => {
    if (next === mode) return;
    if (next === "nominal") setNominal(toNominal(pct, base));
    else if (base > 0) setPct(toPct(nominal, base));
    setMode(next);
  };

  const handleBaseChange = (v) => {
    const b = Number(v) || 0;
    setBase(b);
    if (mode === "percent") setNominal(toNominal(pct, b));
    else if (b > 0) setPct(toPct(nominal, b));
  };

  const resetDefault = () => {
    const d = { ...DEFAULT_PROFIT_SPLIT };
    setPct(d);
    setNominal(toNominal(d, base));
  };

  const handleSave = async () => {
    if (!isSuperAdmin || !isValid || saving) return;
    const finalPct =
      mode === "percent"
        ? mapParts((k) => Number(pct[k]) || 0)
        : mapParts((k) =>
            base > 0
              ? +(((Number(nominal[k]) || 0) / base) * 100).toFixed(4)
              : 0,
          );
    setSaving(true);
    try {
      await onSave(finalPct);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const field = `h-10 w-full rounded-lg px-3 pr-8 text-sm tabular-nums outline-none disabled:opacity-50 ${inputCls}`;
  const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

  return (
    <div className={`max-w-3xl space-y-5 rounded-xl p-5 sm:p-6 ${card}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold">Pengaturan bagi hasil</h4>
          <p className={`text-sm ${subText}`}>
            Berlaku untuk simulator dan perhitungan bagi hasil.
          </p>
        </div>
        <div className={`flex gap-1 rounded-lg border p-1 ${line}`}>
          {[
            ["percent", "Persentase"],
            ["nominal", "Nominal"],
          ].map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              aria-pressed={mode === id}
              className={`h-8 rounded-md px-3 text-sm font-medium ${mode === id ? "bg-[#D4AF37] text-black" : subText}`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {!isSuperAdmin && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-500">
          Hanya Super Admin yang dapat mengubah pengaturan bagi hasil.
        </p>
      )}

      <div>
        <label className={`mb-1 block text-xs ${subText}`}>
          Dasar pembagian (sisa margin)
        </label>
        <RupiahInput
          value={base}
          onChange={handleBaseChange}
          dark={dark}
          className={inputCls}
          disabled={!isSuperAdmin}
        />
      </div>

      <div className={`divide-y border-y ${line} ${divide}`}>
        {parts.map((p) => (
          <div
            key={p.key}
            className="grid items-center gap-2 py-3 sm:grid-cols-[1fr_12rem_10rem]"
          >
            <span className="text-sm font-medium">{p.label}</span>
            {mode === "percent" ? (
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  aria-label={p.label}
                  disabled={!isSuperAdmin}
                  value={round(pct[p.key])}
                  onChange={(e) =>
                    setPct((prev) => ({
                      ...prev,
                      [p.key]: Number(e.target.value) || 0,
                    }))
                  }
                  className={field}
                />
                <span
                  className={`pointer-events-none absolute right-3 top-2.5 text-sm ${subText}`}
                >
                  %
                </span>
              </div>
            ) : (
              <RupiahInput
                value={nominal[p.key]}
                disabled={!isSuperAdmin}
                onChange={(v) =>
                  setNominal((prev) => ({ ...prev, [p.key]: v }))
                }
                dark={dark}
                className={inputCls}
              />
            )}
            <span className={`text-sm tabular-nums sm:text-right ${subText}`}>
              {mode === "percent"
                ? formatRp(effectiveNominal[p.key])
                : `${round(effectivePct[p.key])}%`}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className={`text-sm ${isValid ? subText : "text-red-500"}`}>
          {isValid
            ? "Total alokasi sesuai"
            : mode === "percent"
              ? "Total harus 100%"
              : `Total harus ${formatRp(base)}`}
        </span>
        <span
          className={`text-2xl font-semibold tabular-nums ${isValid ? "text-emerald-500" : "text-red-500"}`}
        >
          {mode === "percent" ? `${round(pctTotal)}%` : formatRp(nominalTotal)}
        </span>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={!isSuperAdmin || saving}
          onClick={resetDefault}
          className={`h-10 rounded-lg border px-4 text-sm font-semibold disabled:opacity-50 ${line}`}
        >
          Reset default (40/40/9/11)
        </button>
        <button
          type="button"
          disabled={!isSuperAdmin || !isValid || saving}
          onClick={handleSave}
          className="h-10 rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-black disabled:opacity-50 inline-flex items-center gap-2"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          Simpan pengaturan
        </button>
      </div>
    </div>
  );
}
