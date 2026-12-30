import { useContext, useState, useMemo } from "react";
import {
  Check,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  Smartphone,
  Tag,
  Lock,
} from "lucide-react";
import { INTERNAL_CATEGORIES, UNIT_STATUSES } from "../constants/index.js";
import { SERIES_LIST } from "../data/appleCatalog.js";
import { formatRp, daysRemaining } from "../lib/format.js";
import {
  getSellerAccessBadge,
  isSimLockedStatus,
  requiresSimAndActivation,
} from "../lib/unitRules.js";
import ColorSwatch from "../components/ui/ColorSwatch.jsx";
import PhoneColorPreview from "../components/ui/PhoneColorPreview.jsx";
import SearchableModelDropdown from "../components/ui/SearchableModelDropdown.jsx";
import Select from "../components/ui/Select.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

export default function StockPage() {
  const {
    dark,
    db,
    coreViewTab,
    setCoreViewTab,
    stockSubTab,
    setStockSubTab,
    stockSearch,
    setStockSearch,
    stockSeriesFilter,
    setStockSeriesFilter,
    stockModelFilter,
    setStockModelFilter,
    stockCatFilter,
    setStockCatFilter,
    stockStatusFilter,
    setStockStatusFilter,
    stockSimFilter,
    setStockSimFilter,
    bulkIds,
    setBulkIds,
    setUnitModalOpen,
    setEditingUnit,
    setDetailUnit,
    handleFinishWarranty,
    isSuperAdmin,
    isSeller,
    isCoreTeam,
    isRegularSeller,
    perms,
    roleUnits,
    coreCounts,
    filteredStock,
    trashUnits,
    card,
    subText,
    inputCls,
    handleSoftDelete,
    handleRestoreUnit,
    handleBulkUpdate,
  } = useContext(AppContext);

  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem("ag_stock_view") || "row";
    } catch {
      return "row";
    }
  });
  const changeView = (next) => {
    setView(next);
    try {
      localStorage.setItem("ag_stock_view", next);
    } catch {}
  };
  const [actionLoading, setActionLoading] = useState({});
  const runAction = async (key, fn) => {
    if (actionLoading[key]) return;
    setActionLoading((prev) => ({ ...prev, [key]: true }));
    try {
      await fn();
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: false }));
    }
  };
  const isGrid = view === "grid";

  const seriesOptions = useMemo(() => [
    { value: "ALL", label: "Semua Seri" },
    ...SERIES_LIST.map((s) => ({ value: s, label: s })),
  ], []);

  const handleSeriesChange = (val) => {
    setStockSeriesFilter(val);
    setStockModelFilter("");
  };

  const statusOptions = useMemo(() => [
    { value: "ALL", label: "Semua Status" },
    ...UNIT_STATUSES.map((s) => ({ value: s, label: s })),
  ], []);

  const simOptions = useMemo(() => [
    { value: "ALL", label: "Semua Status SIM" },
    { value: "LOCKED", label: "SIM LOCKED" },
    { value: "ATT", label: "AT&T Locked" },
    { value: "UNLOCKED", label: "NO SIM RESTRICTIONS" },
  ], []);

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;
  const tag = `rounded border px-1.5 py-0.5 text-xs ${line}`;
  const icon = `flex h-9 w-9 items-center justify-center rounded-lg ${hover}`;
  const action = `h-9 rounded-lg border px-3 text-xs font-semibold ${line} ${hover}`;
  const showList = isSeller || stockSubTab === "list";
  const canAdd = isSuperAdmin || (isSeller && perms.sellerCanSubmitUnit);
  const officialOnly = isRegularSeller && perms.regularOfficialOnly;

  const hasFilter =
    stockSearch ||
    stockModelFilter ||
    stockSeriesFilter !== "ALL" ||
    stockCatFilter !== "ALL" ||
    stockStatusFilter !== "ALL" ||
    stockSimFilter !== "ALL";
  const resetFilter = () => {
    setStockSearch("");
    setStockModelFilter("");
    setStockSeriesFilter("ALL");
    setStockCatFilter("ALL");
    setStockStatusFilter("ALL");
    setStockSimFilter("ALL");
  };

  const tabs = (items, current, onPick) => (
    <div className={`flex max-w-full gap-5 overflow-x-auto border-b ${line}`}>
      {items.map(([id, label, count]) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          aria-pressed={current === id}
          className={`h-10 shrink-0 border-b-2 text-sm ${current === id ? "border-[#D4AF37] font-semibold" : `border-transparent ${subText}`}`}
        >
          {label}
          {count !== undefined && (
            <span className={`ml-1.5 text-xs tabular-nums ${subText}`}>
              {count}
            </span>
          )}
        </button>
      ))}
    </div>
  );

  const simpleRow = (u, title, note, buttonLabel, onClick, loadingKey) => (
    <div
      key={u.id}
      className="flex items-center justify-between gap-3 p-4 text-sm"
    >
      <div className="min-w-0">
        <div className="font-semibold truncate">{title}</div>
        <div className={`text-xs ${subText}`}>{note}</div>
      </div>
      {isSuperAdmin && (
        <button
          type="button"
          onClick={onClick}
          disabled={loadingKey && actionLoading[loadingKey]}
          className={`${action} inline-flex items-center gap-1.5 disabled:opacity-50`}
        >
          {loadingKey && actionLoading[loadingKey] && (
            <Loader2 size={13} className="animate-spin" />
          )}
          {buttonLabel}
        </button>
      )}
    </div>
  );
  const warrantyUnits = db.iphone_units.filter(
    (u) => !u.is_deleted && u.status === "GARANSI",
  );

  return (
    <div className="space-y-4">
      {(isRegularSeller || isCoreTeam) && (
        <div>
          <h3 className="text-lg font-semibold">
            {officialOnly
              ? "Katalog Resmi AG CELL (iBox & Bea Cukai)"
              : isRegularSeller
                ? "Katalog AG CELL"
                : "Katalog Lengkap Core Team"}
          </h3>
          <p className={`text-sm ${subText}`}>
            {isRegularSeller
              ? `${officialOnly ? "Produk resmi bergaransi. " : ""}${roleUnits.filter((u) => u.status === "AVAILABLE").length} unit tersedia.`
              : "iBox & Bea Cukai adalah produk resmi. Inter & WiFi Only khusus Core Team (non-resmi)."}
          </p>
        </div>
      )}

      {isCoreTeam &&
        tabs(
          [
            ["all", "Semua Unit", coreCounts.all],
            ["official", "Resmi (iBox & BC)", coreCounts.official],
            ["internal", "Khusus Core Team", coreCounts.internal],
          ],
          coreViewTab,
          setCoreViewTab,
        )}

      {!isSeller &&
        tabs(
          [
            ["list", "List Stock", roleUnits.length],
            ["warranty", "Masa Garansi", warrantyUnits.length],
            ["trash", "Trash", trashUnits.length],
          ],
          stockSubTab,
          setStockSubTab,
        )}

      {showList && (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-6">
            <div className="relative col-span-2">
              <Search
                size={15}
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${subText}`}
              />
              <input
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                aria-label="Cari unit"
                placeholder="Cari IMEI, model, warna, region"
                className={`${field} pl-9`}
              />
            </div>
            <Select
              icon={Smartphone}
              ariaLabel="Seri"
              value={stockSeriesFilter}
              onChange={handleSeriesChange}
              options={seriesOptions}
              dark={dark}
              className="w-full min-w-0 rounded-lg"
            />
            <div className="min-w-0 lg:col-span-3">
              <SearchableModelDropdown
                value={stockModelFilter}
                onChange={setStockModelFilter}
                seriesFilter={stockSeriesFilter}
                units={roleUnits}
                dark={dark}
              />
            </div>
            <Select
              icon={Tag}
              ariaLabel="Kategori"
              value={stockCatFilter}
              onChange={setStockCatFilter}
              options={[
                { value: "ALL", label: officialOnly ? "Semua Resmi" : "Semua Kategori" },
                { value: "iBox", label: "iBox" },
                { value: "Bea Cukai", label: "Bea Cukai" },
                ...(!officialOnly ? [
                  { value: "Inter", label: "Inter" },
                  { value: "WiFi Only", label: "WiFi Only" },
                ] : []),
              ]}
              dark={dark}
              className="w-full min-w-0 rounded-lg"
            />
            <Select
              ariaLabel="Status"
              value={stockStatusFilter}
              onChange={setStockStatusFilter}
              options={statusOptions}
              dark={dark}
              className="w-full min-w-0 rounded-lg"
            />
            {!officialOnly && (
              <Select
                icon={Lock}
                ariaLabel="Status SIM"
                value={stockSimFilter}
                onChange={setStockSimFilter}
                options={simOptions}
                dark={dark}
                className="w-full min-w-0 rounded-lg"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-sm ${subText}`}>
              {filteredStock.length} unit
            </span>
            {hasFilter && (
              <button type="button" onClick={resetFilter} className={action}>
                Reset filter
              </button>
            )}
            <div className="flex-1" />
            <div className={`flex gap-1 rounded-lg border p-0.5 ${line}`}>
              {[
                ["grid", "Tampilan grid", LayoutGrid],
                ["row", "Tampilan baris", List],
              ].map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={view === id}
                  onClick={() => changeView(id)}
                  className={`flex h-8 w-8 items-center justify-center rounded-md ${view === id ? "bg-[#D4AF37] text-black" : hover}`}
                >
                  <Icon size={15} />
                </button>
              ))}
            </div>
            {isSuperAdmin && bulkIds.length > 0 && (
              <>
                <span className="text-xs font-semibold">
                  {bulkIds.length} dipilih
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runAction("bulk-status", () =>
                      handleBulkUpdate("status", "AVAILABLE"),
                    )
                  }
                  disabled={actionLoading["bulk-status"]}
                  className={`${action} inline-flex items-center gap-1.5 disabled:opacity-50`}
                >
                  {actionLoading["bulk-status"] && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  Set AVAILABLE
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runAction("bulk-vis", () =>
                      handleBulkUpdate("visibility", "Khusus Admin"),
                    )
                  }
                  disabled={actionLoading["bulk-vis"]}
                  className={`${action} inline-flex items-center gap-1.5 disabled:opacity-50`}
                >
                  {actionLoading["bulk-vis"] && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  Khusus Admin
                </button>
              </>
            )}
            {canAdd && (
              <button
                type="button"
                onClick={() => {
                  setEditingUnit(null);
                  setUnitModalOpen(true);
                }}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-sm font-semibold text-black"
              >
                <Plus size={15} />{" "}
                {isSeller ? "Ajukan Unit" : "Tambah / Restock"}
              </button>
            )}
          </div>

          <div
            className={
              isGrid
                ? "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
                : `divide-y rounded-xl ${card} ${divide}`
            }
          >
            {filteredStock.length === 0 && (
              <p className={`col-span-full p-8 text-center text-sm ${subText}`}>
                Nggak ada unit yang cocok.
              </p>
            )}
            {filteredStock.map((u) => {
              const access = getSellerAccessBadge(u, perms);
              const locked =
                requiresSimAndActivation(u) && isSimLockedStatus(u.sim_status);
              const selected = isSuperAdmin && bulkIds.includes(u.id);
              const battery = Math.max(
                0,
                Math.min(100, Number(u.battery_health) || 0),
              );

              const select = isSuperAdmin && (
                <label className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    aria-label={`Pilih ${u.model}`}
                    checked={selected}
                    className="peer sr-only"
                    onChange={(e) =>
                      setBulkIds((prev) =>
                        e.target.checked
                          ? [...prev, u.id]
                          : prev.filter((x) => x !== u.id),
                      )
                    }
                  />
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#D4AF37] ${
                      selected
                        ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                        : dark
                          ? "border-white/25 bg-black/30"
                          : "border-zinc-300 bg-white"
                    }`}
                  >
                    {selected && <Check size={13} strokeWidth={3} />}
                  </span>
                </label>
              );

              const tags = (
                <div className="flex flex-wrap gap-1">
                  <span className={tag}>
                    {u.category} {u.region_code}
                  </span>
                  {isCoreTeam && INTERNAL_CATEGORIES.includes(u.category) && (
                    <span className={`${tag} text-[#D4AF37]`}>
                      Core Team only
                    </span>
                  )}
                  {!isSeller && (
                    <span
                      className={`rounded border px-1.5 py-0.5 text-xs ${access.cls}`}
                    >
                      {access.label}
                    </span>
                  )}
                  {locked && !officialOnly && (
                    <span className={`${tag} text-amber-500`}>
                      {u.locked_carrier || "LOCKED"}
                    </span>
                  )}
                </div>
              );

              const price = (
                <div className={isGrid ? "" : "md:text-right"}>
                  <div className={`text-xs ${subText}`}>Setor</div>
                  <div
                    className={`font-semibold tabular-nums ${isGrid ? "text-xl tracking-tight" : "text-sm"}`}
                  >
                    {formatRp(u.official_setor)}
                  </div>
                  <div className={`text-xs tabular-nums ${subText}`}>
                    {isSeller
                      ? `Min ${formatRp(u.minimum_price)}`
                      : `Modal ${formatRp(u.capital_cost)}`}
                  </div>
                </div>
              );

              const buttons = (
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailUnit(u)}
                    className={icon}
                    title="Detail"
                    aria-label="Detail"
                  >
                    <Eye size={15} />
                  </button>
                  {isSuperAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnit(u);
                          setUnitModalOpen(true);
                        }}
                        className={icon}
                        title="Edit"
                        aria-label="Edit"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(`delete-${u.id}`, () =>
                            handleSoftDelete(u),
                          )
                        }
                        disabled={actionLoading[`delete-${u.id}`]}
                        className={`${icon} hover:text-red-400 disabled:opacity-50`}
                        title="Pindah ke Trash"
                        aria-label="Pindah ke Trash"
                      >
                        {actionLoading[`delete-${u.id}`] ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </>
                  )}
                </div>
              );

              if (isGrid) {
                return (
                  <article
                    key={u.id}
                    className={`flex min-w-0 flex-col overflow-hidden rounded-2xl transition ${card} ${selected ? "ring-2 ring-[#D4AF37]" : "hover:border-[#D4AF37]/50"}`}
                  >
                    <div
                      className={`relative flex h-36 items-center justify-center bg-gradient-to-b ${dark ? "from-white/[0.07] to-transparent" : "from-zinc-100 to-white"}`}
                    >
                      <div className="absolute left-2 top-2">{select}</div>
                      <div className="absolute right-3 top-3">
                        <StatusBadge status={u.status} />
                      </div>
                      <div className="scale-150">
                        <PhoneColorPreview color={u.color} />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div>
                        <h5 className="text-base font-semibold tracking-tight">
                          {u.model}
                        </h5>
                        <div
                          className={`mt-1 flex items-center gap-1.5 text-xs ${subText}`}
                        >
                          <ColorSwatch color={u.color} size={10} /> {u.color},{" "}
                          {u.storage}
                        </div>
                      </div>
                      {tags}
                      <div>
                        <div
                          className={`flex justify-between text-xs ${subText}`}
                        >
                          <span>Battery health</span>
                          <span className="tabular-nums">
                            {u.battery_health}%
                          </span>
                        </div>
                        <div
                          className={`mt-1 h-1 overflow-hidden rounded-full ${dark ? "bg-white/10" : "bg-zinc-200"}`}
                        >
                          <div
                            className={`h-full ${battery < 80 ? "bg-amber-400" : "bg-emerald-500"}`}
                            style={{ width: `${battery}%` }}
                          />
                        </div>
                      </div>
                      <div className={`truncate font-mono text-xs ${subText}`}>
                        IMEI {u.imei_1}
                      </div>
                      <div
                        className={`mt-auto flex flex-wrap items-end justify-between gap-2 border-t pt-3 ${line}`}
                      >
                        {price}
                        {buttons}
                      </div>
                    </div>
                  </article>
                );
              }

              return (
                <div
                  key={u.id}
                  className={`flex min-w-0 items-center gap-3 p-4 ${selected ? "bg-[#D4AF37]/10" : hover}`}
                >
                  {select}
                  <div className="shrink-0">
                    <PhoneColorPreview color={u.color} />
                  </div>
                  <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm font-semibold">{u.model}</h5>
                        <StatusBadge status={u.status} />
                      </div>
                      <div
                        className={`mt-1 flex items-center gap-1.5 text-xs ${subText}`}
                      >
                        <ColorSwatch color={u.color} size={10} /> {u.color},{" "}
                        {u.storage}
                      </div>
                    </div>
                    <div className="min-w-0">
                      {tags}
                      <div
                        className={`mt-1 truncate font-mono text-xs ${subText}`}
                      >
                        {u.imei_1} · BH {u.battery_health}%
                      </div>
                    </div>
                    {price}
                    {buttons}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {!isSeller && stockSubTab === "warranty" && (
        <div className={`divide-y rounded-xl ${card} ${divide}`}>
          {warrantyUnits.length === 0 && (
            <p className={`p-8 text-center text-sm ${subText}`}>
              Nggak ada unit dalam masa garansi.
            </p>
          )}
          {warrantyUnits.map((u) =>
            simpleRow(
              u,
              `${u.model} (${u.imei_1})`,
              `Sisa ${daysRemaining(u.warrantyEndDate)} hari`,
              "Selesai, set SOLD",
              () => runAction(`warranty-${u.id}`, () => handleFinishWarranty(u)),
              `warranty-${u.id}`,
            ),
          )}
        </div>
      )}

      {!isSeller && stockSubTab === "trash" && (
        <div className={`divide-y rounded-xl ${card} ${divide}`}>
          {trashUnits.length === 0 && (
            <p className={`p-8 text-center text-sm ${subText}`}>
              Trash kosong.
            </p>
          )}
          {trashUnits.map((u) =>
            simpleRow(
              u,
              `${u.model}, ${u.category}`,
              u.imei_1,
              "Restore",
              () => runAction(`restore-${u.id}`, () => handleRestoreUnit(u)),
              `restore-${u.id}`,
            ),
          )}
        </div>
      )}
    </div>
  );
}
