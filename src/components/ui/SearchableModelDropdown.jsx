import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Smartphone } from 'lucide-react';
import { APPLE_CATALOG, SERIES_LIST } from '../../data/appleCatalog.js';

export default function SearchableModelDropdown({
  value, onChange, seriesFilter = 'ALL', units = [], dark = true,
  placeholder = 'Semua Model / Tipe', defaultInStockOnly = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(defaultInStockOnly);
  const wrapRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchRef.current?.focus(), 20);
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  const countMap = useMemo(() => {
    const map = {};
    units.forEach(u => { map[u.model] = (map[u.model] || 0) + 1; });
    return map;
  }, [units]);

  const groupedOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const targetSeries = seriesFilter !== 'ALL' ? [seriesFilter] : SERIES_LIST;
    return targetSeries.map(series => {
      const models = Object.keys(APPLE_CATALOG[series] || {}).filter(model => {
        const count = countMap[model] || 0;
        if (inStockOnly && count === 0) return false;
        return !q || `${series} ${model}`.toLowerCase().includes(q);
      }).map(model => ({ model, count: countMap[model] || 0 }));
      return { series, models };
    }).filter(g => g.models.length > 0);
  }, [query, seriesFilter, inStockOnly, countMap]);

  return (
    <div ref={wrapRef} className="relative w-full min-w-[200px]">
      <button
        type="button" onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold outline-none transition ${
          dark ? 'bg-[#141416] border-white/15 text-white hover:border-[#D4AF37]' : 'bg-white border-zinc-300 text-zinc-900 hover:border-[#B89328]'
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <Smartphone size={14} className="text-[#D4AF37] shrink-0" />
          <span className={`truncate ${value ? 'font-bold' : 'opacity-60'}`}>{value || placeholder}</span>
          {value && <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#D4AF37]/20 text-[#D4AF37]">{countMap[value] || 0}</span>}
        </span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180 text-[#D4AF37]' : 'opacity-60'}`} />
      </button>

      {open && (
        <div className={`absolute z-50 left-0 right-0 mt-1.5 rounded-2xl border overflow-hidden min-w-[280px] ${
          dark ? 'bg-[#141416] border-[#D4AF37]/40 text-zinc-100 shadow-2xl shadow-black/70' : 'bg-white border-[#B89328]/40 text-zinc-900 shadow-xl'
        }`}>
          <div className={`p-2.5 border-b space-y-2 ${dark ? 'border-white/10 bg-[#0B0B0D]' : 'border-zinc-200 bg-[#F8F7F4]'}`}>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D4AF37]" />
              <input
                ref={searchRef} type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Cari model/tipe (mis. 13 pro, 17, air)..."
                className={`w-full pl-8 pr-7 py-1.5 rounded-xl text-xs border outline-none ${dark ? 'bg-black/60 border-white/15 text-white' : 'bg-white border-zinc-300'}`}
              />
            </div>
            <div className="inline-flex p-0.5 rounded-lg border text-[10px] font-bold border-white/10">
              <button type="button" onClick={() => setInStockOnly(true)} className={`px-2 py-0.5 rounded ${inStockOnly ? 'bg-[#D4AF37] text-black' : 'opacity-70'}`}>Ada di Stok</button>
              <button type="button" onClick={() => setInStockOnly(false)} className={`px-2 py-0.5 rounded ${!inStockOnly ? 'bg-[#D4AF37] text-black' : 'opacity-70'}`}>Semua Apple</button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto ag-scroll p-2 space-y-1.5">
            <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-white/10 flex justify-between">
              <span>Semua Model / Tipe</span><span className="font-mono text-[10px] opacity-70">{units.length} unit</span>
            </button>
            {groupedOptions.map(g => (
              <div key={g.series}>
                <div className="px-2 pt-1.5 pb-0.5 text-[10px] font-black uppercase text-[#D4AF37]">{g.series}</div>
                {g.models.map(({ model, count }) => (
                  <button
                    key={model} type="button" onClick={() => { onChange(model); setOpen(false); }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${value === model ? 'bg-[#D4AF37] text-black font-bold' : 'hover:bg-white/5'}`}
                  >
                    <span>{model}</span><span className="font-mono text-[10px] opacity-75">{count}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
