import { Check, Radio } from 'lucide-react';
import {
  ALL_OP_IDS,
  INDONESIAN_OPERATORS,
  NON_ACTIVE_CONN_OPTIONS,
} from "../../constants/index.js";

export default function OperatorMultiSelect({ value = [], onChange, dark }) {
  const activeOps = value.filter(v => ALL_OP_IDS.includes(v));
  const nonActive = value.filter(v => NON_ACTIVE_CONN_OPTIONS.includes(v));
  const allSelected = ALL_OP_IDS.every(id => activeOps.includes(id));

  return (
    <div className="space-y-2">
      <button
        type="button" onClick={() => onChange(allSelected ? [] : ['ALL OPERATOR', ...ALL_OP_IDS])}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold ${
          allSelected ? 'bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black border-[#D4AF37]' : dark ? 'bg-black/40 border-white/15' : 'bg-white border-zinc-300'
        }`}
      >
        <span className="flex items-center gap-2"><Radio size={13} /> ALL OPERATOR (7 Operator Indonesia)</span>
        <span className="font-mono text-[10px]">{activeOps.length}/7</span>
      </button>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {INDONESIAN_OPERATORS.map(op => {
          const checked = activeOps.includes(op.id);
          return (
            <button
              key={op.id} type="button"
              onClick={() => {
                const next = checked ? activeOps.filter(x => x !== op.id) : [...activeOps, op.id];
                onChange(ALL_OP_IDS.every(id => next.includes(id)) ? ['ALL OPERATOR', ...next] : next);
              }}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10px] font-semibold ${
                checked ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F5D061]' : dark ? 'bg-black/30 border-white/10 text-zinc-400' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <span className={`w-3 h-3 rounded flex items-center justify-center border ${checked ? 'bg-[#D4AF37] border-[#D4AF37] text-black' : 'border-zinc-500'}`}>
                {checked && <Check size={9} />}
              </span>
              <span className="truncate">{op.label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1">
        {NON_ACTIVE_CONN_OPTIONS.map(st => (
          <button key={st} type="button" onClick={() => onChange(nonActive.includes(st) ? [] : [st])}
            className={`px-2 py-0.5 rounded border text-[10px] ${nonActive.includes(st) ? 'bg-red-500/20 border-red-500/40 text-red-400' : 'border-white/10 opacity-60'}`}>
            {st}
          </button>
        ))}
      </div>
    </div>
  );
}
