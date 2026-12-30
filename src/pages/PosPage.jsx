import { useContext, useMemo } from "react";
import { Check, MessageCircle, Printer, Loader2 } from "lucide-react";
import { formatRp } from "../lib/format.js";
import RupiahInput from "../components/ui/RupiahInput.jsx";
import SearchableModelDropdown from "../components/ui/SearchableModelDropdown.jsx";
import Select from "../components/ui/Select.jsx";
import { AppContext } from "../context/AppContext.jsx";

export default function PosPage() {
  const {
    dark,
    db,
    posModelFilter,
    setPosModelFilter,
    posSubmitting,
    posUnitId,
    setPosUnitId,
    posPrice,
    setPosPrice,
    posExtraCost,
    setPosExtraCost,
    posPayMethod,
    setPosPayMethod,
    posCustId,
    setPosCustId,
    receiptOrder,
    isSuperAdmin,
    isAdmin,
    isSeller,
    isRegularSeller,
    roleUnits,
    posUnits,
    selectedPosUnit,
    card,
    subText,
    inputCls,
    handlePosSubmit,
    handleVerifySale,
    handleCancelSale,
  } = useContext(AppContext);

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const box = `min-w-0 rounded-xl p-4 ${card}`;
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;
  const label = `mb-1 block text-xs ${subText}`;
  const action = `flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold ${line} ${hover}`;
  const pending = db.sales.filter((s) => s.status === "PENDING");
  const profit = selectedPosUnit
    ? posPrice - selectedPosUnit.official_setor - posExtraCost
    : 0;

  const pickUnit = (unit) => {
    setPosUnitId(unit.id);
    setPosPrice(unit.posting_price || unit.official_setor);
  };

  const customerOptions = useMemo(() => [
    { value: "", label: "Customer Umum" },
    ...db.customers.map((c) => ({ value: c.id, label: c.name })),
  ], [db.customers]);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-5">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #receipt, #receipt * { visibility: visible; color: #000 !important; }
          #receipt { position: absolute; left: 0; top: 0; width: 80mm; }
          #receipt button { display: none; }
        }
      `}</style>

      <section className={`${box} lg:col-span-3`}>
        <div className="mb-3 flex justify-between gap-3">
          <h3 className="text-sm font-semibold">
            Pilih unit {isRegularSeller && "(resmi)"}
          </h3>
          <span className={`text-xs ${subText}`}>
            {posUnits.length} tersedia
          </span>
        </div>
        <SearchableModelDropdown
          value={posModelFilter}
          onChange={(m) => {
            setPosModelFilter(m);
            setPosUnitId("");
          }}
          units={roleUnits.filter((u) => u.status === "AVAILABLE")}
          dark={dark}
          defaultInStockOnly
        />
        <div
          className={`mt-3 max-h-[60vh] divide-y overflow-y-auto ag-scroll rounded-lg border ${line} ${divide}`}
        >
          {posUnits.length === 0 && (
            <p className={`p-6 text-center text-sm ${subText}`}>
              Nggak ada unit tersedia.
            </p>
          )}
          {posUnits.map((u) => {
            const active = u.id === posUnitId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => pickUnit(u)}
                aria-pressed={active}
                className={`flex w-full items-center gap-3 p-3 text-left ${active ? "bg-[#D4AF37]/15" : hover}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${active ? "border-[#D4AF37] bg-[#D4AF37] text-black" : line}`}
                >
                  {active && <Check size={12} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {u.model}
                  </span>
                  <span className={`block truncate text-xs ${subText}`}>
                    {u.category}, {u.imei_1}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatRp(u.official_setor)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="min-w-0 space-y-4 lg:col-span-2">
        <form onSubmit={handlePosSubmit} className={`${box} space-y-3`}>
          <div>
            <h3 className="text-sm font-semibold">
              {selectedPosUnit ? selectedPosUnit.model : "Pembayaran"}
            </h3>
            <p className={`text-xs ${subText}`}>
              {selectedPosUnit
                ? selectedPosUnit.imei_1
                : "Pilih unit dulu dari daftar."}
            </p>
          </div>
          <div>
            <span className={label}>Harga jual aktual</span>
            <RupiahInput
              value={posPrice}
              onChange={setPosPrice}
              dark={dark}
              className={inputCls}
            />
          </div>
          <div>
            <span className={label}>Biaya tambahan</span>
            <RupiahInput
              value={posExtraCost}
              onChange={setPosExtraCost}
              dark={dark}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="min-w-0" htmlFor="pos-customer-select">
              <span className={label}>Customer</span>
              <Select
                id="pos-customer-select"
                value={posCustId}
                onChange={setPosCustId}
                options={customerOptions}
                dark={dark}
                className="w-full min-w-0 rounded-lg"
              />
            </label>
            <label className="min-w-0" htmlFor="pos-payment-method">
              <span className={label}>Metode bayar</span>
              <Select
                id="pos-payment-method"
                value={posPayMethod}
                onChange={setPosPayMethod}
                options={[
                  { value: "BANK", label: "Transfer BCA" },
                  { value: "CASH", label: "Tunai Toko" },
                ]}
                dark={dark}
                className="w-full min-w-0 rounded-lg"
              />
            </label>
          </div>
          {selectedPosUnit && (
            <dl
              className={`space-y-1 border-t pt-3 text-sm tabular-nums ${line}`}
            >
              <div className="flex justify-between">
                <dt className={subText}>Setor</dt>
                <dd>{formatRp(selectedPosUnit.official_setor)}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>Cuan seller</dt>
                <dd
                  className={profit < 0 ? "text-red-400" : "text-emerald-500"}
                >
                  {formatRp(profit)}
                </dd>
              </div>
            </dl>
          )}
          <button
            type="submit"
            disabled={!selectedPosUnit || isAdmin || posSubmitting}
            className="h-11 w-full rounded-lg bg-[#D4AF37] text-sm font-semibold text-black disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {posSubmitting && <Loader2 size={16} className="animate-spin" />}
            {posSubmitting
              ? "Memproses..."
              : isSeller
                ? "Ajukan Penjualan (PENDING)"
                : "Proses & Selesaikan"}
          </button>
        </form>

        {receiptOrder && (
          <section className={box}>
            <h3 className="mb-2 text-sm font-semibold">Struk transaksi</h3>
            <div id="receipt" className="space-y-1 font-mono text-xs">
              <div className="font-bold">{db.settings.storeName}</div>
              <div>
                {receiptOrder.invoice} · {receiptOrder.status} ·{" "}
                {receiptOrder.payment_method}
              </div>
              <div>
                {receiptOrder.model} ({receiptOrder.imei_1})
              </div>
              <div className="text-sm font-bold">
                Total: {formatRp(receiptOrder.actual_selling_price)}
              </div>
              <div className="flex gap-2 pt-2 font-sans">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={action}
                >
                  <Printer size={14} /> Cetak
                </button>
                <button
                  type="button"
                  className={action}
                  onClick={() =>
                    window.open(
                      `https://wa.me/?text=${encodeURIComponent(`Struk ${db.settings.storeName}\n${receiptOrder.invoice}\n${receiptOrder.model}\nTotal: ${formatRp(receiptOrder.actual_selling_price)}`)}`,
                      "_blank",
                    )
                  }
                >
                  <MessageCircle size={14} /> WhatsApp
                </button>
              </div>
            </div>
          </section>
        )}

        {!isSeller && pending.length > 0 && (
          <section className={box}>
            <h3 className="mb-2 text-sm font-semibold">
              Menunggu verifikasi ({pending.length})
            </h3>
            <div className={`divide-y ${divide}`}>
              {pending.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate">
                      {s.invoice}, {s.seller_name}
                    </div>
                    <div className={`text-xs ${subText}`}>
                      {formatRp(s.official_setor)}
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerifySale(s)}
                        className={`h-9 rounded-lg border px-3 text-xs font-semibold ${line} ${hover}`}
                      >
                        Verifikasi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelSale(s)}
                        className={`h-9 rounded-lg border px-3 text-xs font-semibold text-red-400 ${line} ${hover}`}
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {isSuperAdmin && db.sales.some((s) => s.status === "VERIFIED") && (
          <section className={box}>
            <h3 className="mb-2 text-sm font-semibold">
              10 transaksi terakhir
            </h3>
            <div className={`divide-y ${divide}`}>
              {db.sales
                .filter((s) => s.status === "VERIFIED")
                .slice(0, 10)
                .map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate">
                        {s.invoice}, {s.model}
                      </div>
                      <div className={`text-xs ${subText}`}>
                        {formatRp(s.actual_selling_price)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelSale(s)}
                      className={`h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold text-red-400 ${line} ${hover}`}
                    >
                      Batalkan
                    </button>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
