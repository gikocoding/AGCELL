import { useContext } from 'react';
import { BadgeCheck, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { INTERNAL_CATEGORIES, UNIT_STATUSES } from '../constants/index.js';
import { SERIES_LIST } from '../data/appleCatalog.js';
import { formatRp, daysRemaining } from '../lib/format.js';
import { getSellerAccessBadge, isSimLockedStatus, requiresSimAndActivation } from '../lib/unitRules.js';
import ColorSwatch from '../components/ui/ColorSwatch.jsx';
import PhoneColorPreview from '../components/ui/PhoneColorPreview.jsx';
import SearchableModelDropdown from '../components/ui/SearchableModelDropdown.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function StockPage() {
  const { dark, db, coreViewTab, setCoreViewTab, stockSubTab, setStockSubTab, stockSearch, setStockSearch, stockSeriesFilter, setStockSeriesFilter, stockModelFilter, setStockModelFilter, stockCatFilter, setStockCatFilter, stockStatusFilter, setStockStatusFilter, stockSimFilter, setStockSimFilter, bulkIds, setBulkIds, setUnitModalOpen, setEditingUnit, setDetailUnit, updateDb, isSuperAdmin, isSeller, isCoreTeam, isRegularSeller, perms, roleUnits, coreCounts, filteredStock, trashUnits, card, subText, inputCls, handleSoftDelete, handleRestoreUnit, handleBulkUpdate } = useContext(AppContext);
  return (
    <div className="space-y-4">
      {/* REGULAR SELLER OFFICIAL LANDING HEADER */}
      {isRegularSeller && (
        <div className={`p-5 rounded-3xl border-2 border-[#CFA856]/50 bg-gradient-to-r ${dark ? 'from-[#1B170C] via-[#141416] to-[#141416]' : 'from-amber-50 to-white'} flex flex-wrap items-center justify-between gap-4`}>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#CFA856]/20 border border-[#CFA856]/40 text-[#F5D061] text-[10px] font-black uppercase tracking-wider mb-2">
              <BadgeCheck size={12} /> Produk Resmi • Defined by Quality
            </div>
            <h3 className="text-lg sm:text-xl font-black">Katalog Resmi AG CELL (iBox & Bea Cukai)</h3>
            <p className={`text-xs mt-1 ${subText}`}>Seluruh unit pada katalog ini merupakan produk resmi bergaransi sesuai branding utama AG CELL.id.</p>
          </div>
          <div className="text-right">
            <div className={`text-[10px] uppercase ${subText}`}>Unit Tersedia</div>
            <div className="text-2xl font-black text-[#D4AF37]">{roleUnits.filter(u => u.status === 'AVAILABLE').length} <span className="text-xs font-normal opacity-70">unit resmi</span></div>
          </div>
        </div>
      )}

      {/* CORE TEAM COMPLETE LANDING HEADER + 3 QUICK TABS */}
      {isCoreTeam && (
        <div className="space-y-3">
          <div className={`p-5 rounded-3xl border border-[#CFA856]/40 ${card} space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">Katalog Lengkap Core Team (Semua Kategori)</h3>
              <span className="px-2.5 py-1 rounded-full bg-[#CFA856]/20 text-[#F5D061] text-[10px] font-black uppercase">Akses Internal Core Team</span>
            </div>
            <p className={`text-xs ${subText}`}>
              <strong className="text-emerald-400">iBox & Bea Cukai</strong> = produk resmi branding utama AG CELL •{' '}
              <strong className="text-[#F5D061]">Inter & WiFi Only</strong> = akses khusus Core Team (Non-Resmi / Internal).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCoreViewTab('all')} className={`px-4 py-2 rounded-xl text-xs font-bold ${coreViewTab === 'all' ? 'bg-[#D4AF37] text-black' : card}`}>
              Semua Unit ({coreCounts.all})
            </button>
            <button onClick={() => setCoreViewTab('official')} className={`px-4 py-2 rounded-xl text-xs font-bold ${coreViewTab === 'official' ? 'bg-emerald-600 text-white' : card}`}>
              Resmi AG CELL — iBox & BC ({coreCounts.official})
            </button>
            <button onClick={() => setCoreViewTab('internal')} className={`px-4 py-2 rounded-xl text-xs font-bold ${coreViewTab === 'internal' ? 'bg-[#CFA856] text-black' : card}`}>
              Khusus Core Team — Inter & WiFi Only ({coreCounts.internal})
            </button>
          </div>
        </div>
      )}

      {/* Super Admin / Admin Sub-tabs */}
      {!isSeller && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setStockSubTab('list')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${stockSubTab === 'list' ? 'bg-[#D4AF37] text-black' : card}`}>List Stock ({roleUnits.length})</button>
          <button onClick={() => setStockSubTab('warranty')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${stockSubTab === 'warranty' ? 'bg-[#D4AF37] text-black' : card}`}>Masa Garansi & Aging</button>
          <button onClick={() => setStockSubTab('trash')} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${stockSubTab === 'trash' ? 'bg-red-600 text-white' : card}`}>Sampah / Trash ({trashUnits.length})</button>
        </div>
      )}

      {(isSeller || stockSubTab === 'list') && (
        <>
          {/* FILTER BAR */}
          <div className={`p-4 rounded-2xl ${card} space-y-3`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D4AF37]" />
                <input value={stockSearch} onChange={e => setStockSearch(e.target.value)} placeholder="Cari IMEI, model, warna, region..." className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none ${inputCls}`} />
              </div>
              <select value={stockSeriesFilter} onChange={e => { setStockSeriesFilter(e.target.value); setStockModelFilter(''); }} className={`px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`}>
                <option value="ALL">Semua Seri</option>
                {SERIES_LIST.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="lg:col-span-2">
                <SearchableModelDropdown value={stockModelFilter} onChange={setStockModelFilter} seriesFilter={stockSeriesFilter} units={roleUnits} dark={dark} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* STRICT CATEGORY FILTER: Regular Seller only sees Resmi, iBox, Bea Cukai! */}
              <select value={stockCatFilter} onChange={e => setStockCatFilter(e.target.value)} className={`px-3 py-1.5 rounded-xl text-xs outline-none ${inputCls}`}>
                <option value="ALL">{isRegularSeller ? 'Semua Resmi' : 'Semua Kategori'}</option>
                <option value="iBox">iBox</option>
                <option value="Bea Cukai">Bea Cukai</option>
                {!isRegularSeller && (
                  <>
                    <option value="Inter">Inter</option>
                    <option value="WiFi Only">WiFi Only</option>
                  </>
                )}
              </select>

              <select value={stockStatusFilter} onChange={e => setStockStatusFilter(e.target.value)} className={`px-3 py-1.5 rounded-xl text-xs outline-none ${inputCls}`}>
                <option value="ALL">Semua Status</option>
                {UNIT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>

              {/* Hide ALL Inter SIM/AT&T filters for Regular Seller! */}
              {!isRegularSeller && (
                <select value={stockSimFilter} onChange={e => setStockSimFilter(e.target.value)} className={`px-3 py-1.5 rounded-xl text-xs outline-none ${inputCls}`}>
                  <option value="ALL">Semua Status SIM</option>
                  <option value="LOCKED">SIM LOCKED</option>
                  <option value="ATT">AT&T Locked</option>
                  <option value="UNLOCKED">NO SIM RESTRICTIONS</option>
                </select>
              )}

              <div className="flex-1" />

              {isSuperAdmin && bulkIds.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#D4AF37]">{bulkIds.length} dipilih:</span>
                  <button onClick={() => handleBulkUpdate('status', 'AVAILABLE')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold">Set AVAILABLE</button>
                  <button onClick={() => handleBulkUpdate('visibility', 'Khusus Admin')} className="px-2 py-1 rounded bg-zinc-600 text-white text-[10px] font-bold">Khusus Admin</button>
                </div>
              )}

              {(isSuperAdmin || (isSeller && perms.sellerCanSubmitUnit)) && (
                <button onClick={() => { setEditingUnit(null); setUnitModalOpen(true); }} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black text-xs font-bold flex items-center gap-1.5">
                  <Plus size={14} /> {isSeller ? 'Ajukan Unit' : 'Tambah / Restock'}
                </button>
              )}
            </div>
          </div>

          {/* STOCK CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredStock.map(u => {
              const accessBadge = getSellerAccessBadge(u, perms);
              const isInternalUnit = INTERNAL_CATEGORIES.includes(u.category);
              const locked = requiresSimAndActivation(u) && isSimLockedStatus(u.sim_status);
              return (
                <div key={u.id} className={`p-4 rounded-2xl ${card} flex flex-col gap-3 hover:border-[#D4AF37]/60 transition`}>
                  <div className="flex items-start gap-3">
                    {isSuperAdmin && (
                      <input type="checkbox" checked={bulkIds.includes(u.id)} onChange={e => setBulkIds(prev => e.target.checked ? [...prev, u.id] : prev.filter(x => x !== u.id))} className="mt-1 accent-[#D4AF37]" />
                    )}
                    <PhoneColorPreview color={u.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="font-bold text-sm truncate">{u.model}</h5>
                        <StatusBadge status={u.status} />
                      </div>
                      <div className={`text-xs flex items-center gap-1.5 mt-0.5 ${subText}`}><ColorSwatch color={u.color} size={10} /> {u.color} • {u.storage}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37]">{u.category} • {u.region_code}</span>
                        {isCoreTeam && isInternalUnit && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#CFA856] text-black">CORE TEAM ONLY</span>
                        )}
                        {!isSeller && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${accessBadge.cls}`}>{accessBadge.label}</span>
                        )}
                        {locked && !isRegularSeller && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">🔒 {u.locked_carrier || 'LOCKED'}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className={`text-[11px] font-mono px-2.5 py-1.5 rounded-lg flex justify-between ${dark ? 'bg-black/40' : 'bg-zinc-100'}`}>
                    <span>{u.imei_1}</span><span className="text-emerald-400">BH {u.battery_health}%</span>
                  </div>
                  <div className={`flex items-center justify-between text-xs pt-2 border-t ${dark ? 'border-white/10' : 'border-zinc-200'}`}>
                    <div>
                      <span className={subText}>Setor: </span><strong className="text-[#D4AF37]">{formatRp(u.official_setor)}</strong>
                      <span className={`block text-[10px] ${subText}`}>{isSeller ? `Min: ${formatRp(u.minimum_price)}` : `Modal: ${formatRp(u.capital_cost)}`}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setDetailUnit(u)} className="p-2 rounded-lg hover:bg-white/10" title="Detail"><Eye size={14} /></button>
                      {isSuperAdmin && (
                        <>
                          <button onClick={() => { setEditingUnit(u); setUnitModalOpen(true); }} className="p-2 rounded-lg hover:bg-white/10 text-sky-400" title="Edit"><Edit3 size={14} /></button>
                          <button onClick={() => handleSoftDelete(u)} className="p-2 rounded-lg hover:bg-white/10 text-red-400" title="Pindah ke Trash"><Trash2 size={14} /></button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* GARANSI & AGING */}
      {!isSeller && stockSubTab === 'warranty' && (
        <div className={`p-5 rounded-2xl ${card} space-y-2.5`}>
          <h4 className="font-bold text-sm text-sky-400">Unit Dalam Masa Garansi ({db.settings.unitWarrantyDays} hari)</h4>
          {db.iphone_units.filter(u => !u.is_deleted && u.status === 'GARANSI').map(u => (
            <div key={u.id} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${dark ? 'bg-black/40 border-white/10' : 'bg-zinc-50 border-zinc-200'}`}>
              <div><div className="font-bold">{u.model} ({u.imei_1})</div><div className={subText}>Sisa {daysRemaining(u.warrantyEndDate)} hari</div></div>
              {isSuperAdmin && <button onClick={() => updateDb(p => ({ ...p, iphone_units: p.iphone_units.map(x => x.id === u.id ? { ...x, status: 'SOLD' } : x) }))} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Selesai → SOLD</button>}
            </div>
          ))}
        </div>
      )}

      {/* TRASH (SOFT DELETE) */}
      {!isSeller && stockSubTab === 'trash' && (
        <div className={`p-5 rounded-2xl ${card} space-y-2.5`}>
          <h4 className="font-bold text-sm text-red-400">Sampah / Trash ({trashUnits.length})</h4>
          {trashUnits.length === 0 ? <p className={`text-xs ${subText}`}>Trash kosong.</p> : trashUnits.map(u => (
            <div key={u.id} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${dark ? 'bg-black/40 border-white/10' : 'bg-zinc-50 border-zinc-200'}`}>
              <div><div className="font-bold">{u.model} — {u.category}</div><div className="font-mono text-[10px] opacity-70">{u.imei_1}</div></div>
              {isSuperAdmin && <button onClick={() => handleRestoreUnit(u)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Restore</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
