import { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { analyzeImeiLuhn } from '../../lib/imei.js';

export default function ImeiInputWithCorrection({ label, value, onChange, required = false, existingUnits = [], excludeUnitId = null, dark }) {
  const [showFormula, setShowFormula] = useState(false);
  const analysis = useMemo(() => analyzeImeiLuhn(value), [value]);
  const { digits, first14, ready, oddDigits, evenSteps, oddSum, evenSum, totalSum, expectedCheck, actualCheck, valid } = analysis;
  const len = digits.length;

  const duplicateUnit = useMemo(() => {
    if (len !== 15) return null;
    return existingUnits.find(u => u.id !== excludeUnitId && u.imei_1 === digits) || null;
  }, [digits, len, existingUnits, excludeUnitId]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold opacity-80">{label} {required && <span className="text-red-400">*</span>}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowFormula(s => !s)} className="text-[10px] font-semibold text-[#D4AF37] hover:underline">Rumus 5 Langkah</button>
          <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${valid && !duplicateUnit ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>{len}/15</span>
        </div>
      </div>
      <input
        type="text" inputMode="numeric" value={digits} onChange={e => onChange(e.target.value.replace(/\D/g, ''))}
        placeholder="Masukkan 14 atau 15 digit IMEI..."
        className={`w-full px-3 py-2 rounded-xl font-mono text-xs border outline-none ${dark ? 'bg-black/50 text-white border-white/15 focus:border-[#D4AF37]' : 'bg-white border-zinc-300'}`}
      />
      {len === 14 && (
        <div className="p-2 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/40 text-[11px] flex items-center justify-between gap-2">
          <span>Digit ke-15 hasil rumus: <strong className="font-mono">{expectedCheck}</strong></span>
          <button type="button" onClick={() => onChange(`${first14}${expectedCheck}`)} className="px-2.5 py-1 rounded-lg bg-[#D4AF37] text-black font-bold">Lengkapi (+{expectedCheck})</button>
        </div>
      )}
      {len > 15 && (
        <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] flex items-center justify-between gap-2">
          <span>Kelebihan {len - 15} digit.</span>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => onChange(digits.slice(0, 15))} className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">15 Pertama</button>
            <button type="button" onClick={() => onChange(digits.slice(-15))} className="px-2 py-0.5 rounded bg-red-600 text-white font-bold">15 Terakhir</button>
          </div>
        </div>
      )}
      {len === 15 && duplicateUnit && (
        <div className="text-[11px] text-red-400 font-semibold">
          Duplikat! Terdaftar pada {duplicateUnit.model} ({duplicateUnit.is_deleted ? 'TRASH' : duplicateUnit.status}).
        </div>
      )}
      {len === 15 && !duplicateUnit && !valid && (
        <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] flex items-center justify-between gap-2">
          <span>Digit ke-15 salah (seharusnya {expectedCheck}, bukan {actualCheck}).</span>
          <button type="button" onClick={() => onChange(`${first14}${expectedCheck}`)} className="px-2.5 py-1 rounded-lg bg-[#D4AF37] text-black font-bold">Koreksi</button>
        </div>
      )}
      {len === 15 && !duplicateUnit && valid && (
        <div className="text-[11px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 size={13} /> IMEI Valid Luhn 5-Langkah & Unik</div>
      )}
      {showFormula && ready && (
        <div className={`p-2.5 rounded-xl border text-[10px] font-mono space-y-1 ${dark ? 'bg-black/40 border-white/10' : 'bg-zinc-50 border-zinc-200'}`}>
          <div>1) 14 digit: {first14.split('').join(' ')}</div>
          <div>2–3) Genap ×2: {evenSteps.map(s => `d${s.pos}:${s.reduced}`).join(', ')} (={evenSum})</div>
          <div>4) Total Ganjil ({oddSum}) + Genap ({evenSum}) = {totalSum}</div>
          <div>5) Digit ke-15 = (10 − ({totalSum} mod 10)) mod 10 = <strong className="text-[#D4AF37]">{expectedCheck}</strong></div>
        </div>
      )}
    </div>
  );
}
