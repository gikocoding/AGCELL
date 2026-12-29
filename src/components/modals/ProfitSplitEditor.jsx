import { useState } from 'react';
import { DEFAULT_PROFIT_SPLIT, normalizeProfitSplit } from '../../lib/profitSplit.js';
import { formatRp } from '../../lib/format.js';
import RupiahInput from '../ui/RupiahInput.jsx';

export default function ProfitSplitEditor({ profitSplit, defaultBase, isSuperAdmin, onSave, dark, card, subText, inputCls }) {
  const parts = [
    { key: 'founder', label: 'Founder', color: 'text-[#D4AF37]' },
    { key: 'investor', label: 'Investor', color: 'text-sky-400' },
    { key: 'coreTeam', label: 'Core Team', color: 'text-[#F5D061]' },
    { key: 'companyCash', label: 'Kas Perusahaan', color: 'text-emerald-400' },
  ];
  const initSplit = normalizeProfitSplit(profitSplit);
  const initBase = Number(defaultBase) > 0 ? Math.round(Number(defaultBase)) : 10000000;
  const toNominal = (p, b) => ({
    founder: Math.round((Number(p.founder) || 0) * b / 100),
    investor: Math.round((Number(p.investor) || 0) * b / 100),
    coreTeam: Math.round((Number(p.coreTeam) || 0) * b / 100),
    companyCash: Math.round((Number(p.companyCash) || 0) * b / 100),
  });
  const [mode, setMode] = useState('percent');
  const [pct, setPct] = useState(initSplit);
  const [base, setBase] = useState(initBase);
  const [nominal, setNominal] = useState(() => toNominal(initSplit, initBase));
  const [status, setStatus] = useState("");

  const effectivePct = mode === 'percent'
    ? pct
    : {
      founder: base > 0 ? (Number(nominal.founder) || 0) / base * 100 : 0,
      investor: base > 0 ? (Number(nominal.investor) || 0) / base * 100 : 0,
      coreTeam: base > 0 ? (Number(nominal.coreTeam) || 0) / base * 100 : 0,
      companyCash: base > 0 ? (Number(nominal.companyCash) || 0) / base * 100 : 0,
    };
  const effectiveNominal = mode === 'percent' ? toNominal(pct, base) : nominal;
  const pctTotal = parts.reduce((s, p) => s + (Number(effectivePct[p.key]) || 0), 0);
  const nominalTotal = parts.reduce((s, p) => s + (Number(effectiveNominal[p.key]) || 0), 0);
  const isValid = mode === 'percent'
    ? Math.abs(pctTotal - 100) < 0.1
    : base > 0 && Math.abs(nominalTotal - base) <= 1;

  const switchMode = (next) => {
    if (next === mode) return;
    if (next === 'nominal') {
      setNominal(toNominal(pct, base));
    } else if (base > 0) {
      setPct({
        founder: (Number(nominal.founder) || 0) / base * 100,
        investor: (Number(nominal.investor) || 0) / base * 100,
        coreTeam: (Number(nominal.coreTeam) || 0) / base * 100,
        companyCash: (Number(nominal.companyCash) || 0) / base * 100,
      });
    }
    setMode(next);
  };

  const handleBaseChange = (v) => {
    const b = Number(v) || 0;
    setBase(b);
    if (mode === 'percent') {
      setNominal(toNominal(pct, b));
    } else if (b > 0) {
      setPct({
        founder: (Number(nominal.founder) || 0) / b * 100,
        investor: (Number(nominal.investor) || 0) / b * 100,
        coreTeam: (Number(nominal.coreTeam) || 0) / b * 100,
        companyCash: (Number(nominal.companyCash) || 0) / b * 100,
      });
    }
  };

  const resetDefault = () => {
    const d = { ...DEFAULT_PROFIT_SPLIT };
    setPct(d);
    setNominal(toNominal(d, base));
  };

  const  handleSave = async () => {
    if (!isSuperAdmin || !isValid) return;
    let finalPct;
    if (mode === 'percent') {
      finalPct = {
        founder: Number(pct.founder) || 0,
        investor: Number(pct.investor) || 0,
        coreTeam: Number(pct.coreTeam) || 0,
        companyCash: Number(pct.companyCash) || 0,
      };
    } else {
      finalPct = {
        founder: base > 0 ? +((Number(nominal.founder) || 0) / base * 100).toFixed(4) : 0,
        investor: base > 0 ? +((Number(nominal.investor) || 0) / base * 100).toFixed(4) : 0,
        coreTeam: base > 0 ? +((Number(nominal.coreTeam) || 0) / base * 100).toFixed(4) : 0,
        companyCash: base > 0 ? +((Number(nominal.companyCash) || 0) / base * 100).toFixed(4) : 0,
      };
    }
   setStatus('Menyimpan...');
    try {
      await onSave(finalPct);
      setStatus('Tersimpan ✓');
    } catch (err) {
      console.error(err);
      setStatus('Gagal menyimpan, cek console');
    }
  };

  const numFieldCls = `w-full px-3 py-2 rounded-xl text-xs font-mono font-semibold outline-none disabled:opacity-50 ${inputCls}`;

  return (
    <div className={`p-5 rounded-2xl ${card} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-black text-sm text-[#D4AF37]">
            Pengaturan Bagi Hasil AG CELL
          </h4>
          <p className={`text-[11px] ${subText} mt-0.5`}>
            Atur porsi Founder, Investor, Core Team, dan Kas Perusahaan dalam
            bentuk persentase atau nominal. Berlaku untuk simulator &
            perhitungan bagi hasil.
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => switchMode("percent")}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${mode === "percent" ? "bg-[#D4AF37] text-black" : card}`}
          >
            Persentase (%)
          </button>
          <button
            type="button"
            onClick={() => switchMode("nominal")}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${mode === "nominal" ? "bg-[#D4AF37] text-black" : card}`}
          >
            Nominal (Rp)
          </button>
        </div>
      </div>
      {!isSuperAdmin && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs">
          Hanya Super Admin yang dapat mengubah pengaturan bagi hasil.
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
            Dasar Pembagian / Sisa Margin
          </label>
          <RupiahInput
            value={base}
            onChange={handleBaseChange}
            dark={dark}
            className={inputCls}
            disabled={!isSuperAdmin}
          />
          <p className={`text-[10px] ${subText} mt-1`}>
            Nominal dihitung dari {formatRp(base)} sisa margin.
          </p>
        </div>
        <div
          className={`p-3 rounded-xl border ${dark ? "bg-black/30 border-white/10" : "bg-zinc-50 border-zinc-200"}`}
        >
          <div className={`text-[10px] uppercase ${subText}`}>
            Total Alokasi
          </div>
          {mode === "percent" ? (
            <div
              className={`text-lg font-black ${Math.abs(pctTotal - 100) < 0.1 ? "text-emerald-400" : "text-red-400"}`}
            >
              {Math.round(pctTotal * 100) / 100}%
            </div>
          ) : (
            <div
              className={`text-lg font-black ${isValid ? "text-emerald-400" : "text-red-400"}`}
            >
              {formatRp(nominalTotal)}
            </div>
          )}
          <div
            className={`text-[10px] ${isValid ? "text-emerald-400" : "text-red-400"}`}
          >
            {isValid
              ? "Valid — total sesuai 100% / dasar pembagian."
              : mode === "percent"
                ? "Total persentase harus 100%."
                : `Total nominal harus sama dengan ${formatRp(base)}.`}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {parts.map((p) => (
          <div
            key={p.key}
            className={`p-3 rounded-xl border ${dark ? "bg-black/30 border-white/10" : "bg-zinc-50 border-zinc-200"} space-y-2`}
          >
            <div className={`text-xs font-black ${p.color}`}>{p.label}</div>
            {mode === "percent" ? (
              <>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    disabled={!isSuperAdmin}
                    value={Math.round((Number(pct[p.key]) || 0) * 100) / 100}
                    onChange={(e) =>
                      setPct((prev) => ({
                        ...prev,
                        [p.key]: Number(e.target.value) || 0,
                      }))
                    }
                    className={numFieldCls}
                  />
                  <span className="absolute right-3 text-xs font-bold opacity-60 pointer-events-none">
                    %
                  </span>
                </div>
                <div className={`text-[11px] ${subText}`}>
                  ≈{" "}
                  <strong className="text-white">
                    {formatRp(effectiveNominal[p.key])}
                  </strong>
                </div>
              </>
            ) : (
              <>
                <RupiahInput
                  value={nominal[p.key]}
                  disabled={!isSuperAdmin}
                  onChange={(v) =>
                    setNominal((prev) => ({ ...prev, [p.key]: v }))
                  }
                  dark={dark}
                  className={inputCls}
                />
                <div className={`text-[11px] ${subText}`}>
                  ≈{" "}
                  <strong className="text-white">
                    {Math.round((Number(effectivePct[p.key]) || 0) * 100) / 100}
                    %
                  </strong>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          disabled={!isSuperAdmin}
          onClick={resetDefault}
          className="px-4 py-2 rounded-xl border border-white/15 text-xs font-bold disabled:opacity-50"
        >
          Reset Default (40/40/9/11)
        </button>
        <button
          type="button"
          disabled={!isSuperAdmin || !isValid}
          onClick={handleSave}
          className="px-5 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold disabled:opacity-50"
        >
          Simpan Pengaturan
        </button>
      </div>
    </div>
  );
}
