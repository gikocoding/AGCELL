import { useContext, useEffect, useMemo, useState } from "react";
import { X, Plus, Trash2, Package, CreditCard, Loader2 } from "lucide-react";
import { formatDate, formatRp } from "../../lib/format.js";
import StatusBadge from "../ui/StatusBadge.jsx";
import RupiahInput from "../ui/RupiahInput.jsx";
import Select from "../ui/Select.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { purchasesAPI } from "../../services/api.js";
import { getApiErrorMessage } from "../../lib/backendAdapters.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";

export default function PurchaseDetailModal({ purchase, onClose, onRefresh }) {
  const { dark, card, subText, inputCls, db, isSuperAdmin, notify } =
    useContext(AppContext);
  const { confirm, confirmState, handleConfirm, handleCancel } = useConfirm();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addUnitId, setAddUnitId] = useState("");
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("BANK");
  const [payNote, setPayNote] = useState("");
  const [showPayForm, setShowPayForm] = useState(false);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    loadDetail();
  }, [purchase.id]);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const data = await purchasesAPI.getById(purchase.id);
      setDetail(data);
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal memuat detail purchase."), "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUnit = async () => {
    if (!addUnitId.trim() || actionLoading.addUnit) return;
    setActionLoading((prev) => ({ ...prev, addUnit: true }));
    try {
      await purchasesAPI.addUnit(purchase.id, addUnitId.trim());
      notify("Unit ditambahkan ke PO.");
      setAddUnitId("");
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal menambahkan unit."), "error");
    } finally {
      setActionLoading((prev) => ({ ...prev, addUnit: false }));
    }
  };

  const handleRemoveUnit = async (unitId) => {
    if (actionLoading[`remove-${unitId}`]) return;
    const unit = detail.units.find((u) => u.id === unitId);
    const ok = await confirm({
      title: "Lepas Unit dari PO",
      message: `Lepas ${unit?.model || "unit"} dari PO ini?`,
      confirmLabel: "Lepas",
      variant: "danger",
    });
    if (!ok) return;
    setActionLoading((prev) => ({ ...prev, [`remove-${unitId}`]: true }));
    try {
      await purchasesAPI.removeUnit(purchase.id, unitId);
      notify("Unit dilepas dari PO.");
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal melepas unit."), "error");
    } finally {
      setActionLoading((prev) => ({ ...prev, [`remove-${unitId}`]: false }));
    }
  };

  const handleMarkReceived = async () => {
    if (actionLoading.markReceived) return;
    const ok = await confirm({
      title: "Tandai Diterima",
      message: `Tandai PO ${purchase.code} sebagai RECEIVED? Status tidak bisa diubah lagi.`,
      confirmLabel: "Tandai Diterima",
    });
    if (!ok) return;
    setActionLoading((prev) => ({ ...prev, markReceived: true }));
    try {
      await purchasesAPI.markReceived(purchase.id);
      notify("PO ditandai RECEIVED.");
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal mark received."), "error");
    } finally {
      setActionLoading((prev) => ({ ...prev, markReceived: false }));
    }
  };

  const handlePay = async () => {
    if (actionLoading.pay) return;
    const amount = Number(payAmount);
    if (amount <= 0) {
      notify("Nominal pembayaran harus lebih dari 0.", "error");
      return;
    }
    setActionLoading((prev) => ({ ...prev, pay: true }));
    try {
      await purchasesAPI.pay(purchase.id, {
        payment_method: payMethod,
        amount,
        note: payNote.trim() || undefined,
      });
      notify("Pembayaran berhasil dicatat.");
      setShowPayForm(false);
      setPayAmount(0);
      setPayNote("");
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal mencatat pembayaran."), "error");
    } finally {
      setActionLoading((prev) => ({ ...prev, pay: false }));
    }
  };

  const availableUnits = db.iphone_units.filter(
    (u) => !u.is_deleted && !u.batch_id && u.status !== "SOLD",
  );

  const availableUnitOptions = useMemo(
    () => [
      { value: "", label: "Pilih unit untuk ditambahkan" },
      ...availableUnits.map((u) => ({
        value: u.id,
        label: `${u.model} - ${u.imei_1} (${u.status})`,
      })),
    ],
    [availableUnits]
  );

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.05]" : "hover:bg-zinc-100";
  const soft = dark ? "bg-white/[0.03]" : "bg-zinc-50";
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;
  const label = `mb-1 block text-xs ${subText}`;
  const btn =
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50";
  const primary = `${btn} bg-[#D4AF37] text-black hover:bg-[#E0BD4A]`;
  const secondary = `${btn} border ${line} ${hover}`;
  const canReceive = isSuperAdmin && detail && detail.status !== "RECEIVED";
  const canPay = isSuperAdmin && detail && Number(detail.payable) > 0;
  const units = detail?.units || [];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="po-title"
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl shadow-2xl ${card}`}
      >
        <header
          className={`flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6 ${line}`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="po-title" className="truncate text-lg font-semibold">
                {purchase.code}
              </h3>
              {!loading && detail && <StatusBadge status={detail.status} />}
            </div>
            <p className={`text-sm ${subText}`}>Detail Purchase Order</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className={`shrink-0 rounded-lg p-2 ${hover}`}
          >
            <X size={18} />
          </button>
        </header>

        <div className="ag-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4AF37] border-t-transparent" />
            </div>
          ) : !detail ? (
            <p className={`py-12 text-center text-sm ${subText}`}>
              Data tidak ditemukan.
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[
                  ["Supplier", detail.supplier_name],
                  ["Tanggal", formatDate(detail.date)],
                  ["Jumlah unit", detail.unit_count],
                ].map(([name, value]) => (
                  <div key={name} className="min-w-0">
                    <dt className={label}>{name}</dt>
                    <dd className="break-words text-sm font-medium">{value}</dd>
                  </div>
                ))}
              </dl>

              <dl
                className={`grid gap-4 rounded-xl p-4 sm:grid-cols-2 ${soft}`}
              >
                <div>
                  <dt className={label}>Total biaya</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    {formatRp(detail.total_cost)}
                  </dd>
                </div>
                <div>
                  <dt className={label}>Belum dibayar</dt>
                  <dd
                    className={`text-2xl font-semibold tabular-nums ${Number(detail.payable) > 0 ? "text-red-500" : ""}`}
                  >
                    {formatRp(detail.payable)}
                  </dd>
                </div>
              </dl>

              {detail.note && (
                <div>
                  <p className={label}>Catatan</p>
                  <p className="text-sm">{detail.note}</p>
                </div>
              )}

              {showPayForm && (
                <div className={`space-y-3 rounded-xl border p-4 ${line}`}>
                  <h4 className="text-sm font-semibold">Catat pembayaran</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label htmlFor="purchase-pay-method">
                      <span className={label}>Metode</span>
                      <Select
                        id="purchase-pay-method"
                        value={payMethod}
                        onChange={setPayMethod}
                        options={[
                          { value: "BANK", label: "BANK" },
                          { value: "CASH", label: "CASH" },
                        ]}
                        dark={dark}
                        className="rounded-lg"
                      />
                    </label>
                    <div>
                      <span className={label}>Nominal</span>
                      <RupiahInput
                        value={payAmount}
                        onChange={setPayAmount}
                        dark={dark}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <label className="block">
                    <span className={label}>Catatan</span>
                    <input
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                      placeholder="TF ke supplier..."
                      className={field}
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPayForm(false)}
                      disabled={actionLoading.pay}
                      className={secondary}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handlePay}
                      disabled={actionLoading.pay}
                      className={`${primary} inline-flex items-center gap-2`}
                    >
                      {actionLoading.pay && <Loader2 size={16} className="animate-spin" />}
                      Simpan pembayaran
                    </button>
                  </div>
                </div>
              )}

              <section className="space-y-3">
                <h4 className="text-sm font-semibold">
                  Unit di PO ({units.length})
                </h4>

                {isSuperAdmin && (
                  <div className="flex gap-2">
                    <div className="flex-1 min-w-0">
                      <Select
                        value={addUnitId}
                        onChange={setAddUnitId}
                        options={availableUnitOptions}
                        ariaLabel="Pilih unit"
                        dark={dark}
                        disabled={actionLoading.addUnit}
                        className="rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddUnit}
                      disabled={!addUnitId || actionLoading.addUnit}
                      className={`${secondary} shrink-0 inline-flex items-center gap-2`}
                    >
                      {actionLoading.addUnit ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                      Tambah
                    </button>
                  </div>
                )}

                {units.length === 0 ? (
                  <p
                    className={`rounded-xl border border-dashed p-8 text-center text-sm ${line} ${subText}`}
                  >
                    Belum ada unit dalam PO ini.
                  </p>
                ) : (
                  <ul
                    className={`divide-y rounded-xl border ${line} ${divide}`}
                  >
                    {units.map((u) => (
                      <li
                        key={u.id}
                        className="flex flex-wrap items-center gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {u.model}
                          </p>
                          <p
                            className={`truncate font-mono text-xs ${subText}`}
                          >
                            {u.imei_1}
                          </p>
                        </div>
                        <StatusBadge status={u.status} />
                        <span className="w-28 text-right text-sm font-semibold tabular-nums">
                          {formatRp(u.capital_cost)}
                        </span>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleRemoveUnit(u.id)}
                            disabled={actionLoading[`remove-${u.id}`]}
                            aria-label={`Lepas ${u.model}`}
                            title="Lepas unit"
                            className={`rounded-lg p-2 text-red-500 ${hover} disabled:opacity-50`}
                          >
                            {actionLoading[`remove-${u.id}`] ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>

        <footer
          className={`flex flex-wrap items-center justify-between gap-2 border-t px-5 py-4 sm:px-6 ${line}`}
        >
          <button type="button" onClick={onClose} className={secondary}>
            Tutup
          </button>
          {!loading && (canReceive || canPay) && (
            <div className="flex flex-wrap gap-2">
              {canReceive && (
                <button
                  type="button"
                  onClick={handleMarkReceived}
                  disabled={actionLoading.markReceived}
                  className={`${canPay ? secondary : primary} inline-flex items-center gap-2`}
                >
                  {actionLoading.markReceived ? <Loader2 size={16} className="animate-spin" /> : <Package size={16} />}
                  Tandai diterima
                </button>
              )}
              {canPay && !showPayForm && (
                <button
                  type="button"
                  onClick={() => setShowPayForm(true)}
                  className={`${primary} inline-flex items-center gap-2`}
                >
                  <CreditCard size={16} /> Bayar
                </button>
              )}
            </div>
          )}
        </footer>
      </div>
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={confirmState.cancelLabel}
        variant={confirmState.variant}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        dark={dark}
      />
    </div>
  );
}
