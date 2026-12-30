import { useState } from "react";
import { Loader2, X } from "lucide-react";
import RupiahInput from "../ui/RupiahInput.jsx";
import Select from "../ui/Select.jsx";

const localToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

export default function PurchaseFormModal({
  dark,
  inputCls,
  card,
  item,
  suppliers = [],
  existingPurchases = [],
  onClose,
  onSave,
}) {
  const isEdit = !!item;
  const today = localToday();
  const [code, setCode] = useState(
    item?.code ||
      `PO-${new Date().getFullYear()}-${String((existingPurchases?.length || 0) + 1).padStart(3, "0")}`,
  );
  const [date, setDate] = useState(
    item?.date ? String(item.date).slice(0, 10) : today,
  );
  const [supplierId, setSupplierId] = useState(() => {
    if (!item) return suppliers[0]?.id || "";
    const byId = suppliers.find((s) => s.id === item.supplier_id);
    if (byId) return byId.id;
    const byName = suppliers.find((s) => s.name === item.supplier_name);
    if (byName) return byName.id;
    return item.supplier_name ? "__legacy" : suppliers[0]?.id || "";
  });
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [supplierQuery, setSupplierQuery] = useState("");
  const [unitCount, setUnitCount] = useState(item?.unit_count ?? 1);
  const [totalCost, setTotalCost] = useState(item?.total_cost || 0);
  const [status, setStatus] = useState(item?.status || "ORDERED");
  const [payable, setPayable] = useState(item?.payable || 0);
  const [note, setNote] = useState(item?.note || "");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const fieldCls = `w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`;

  const supplierName =
    supplierId === "__legacy"
      ? item?.supplier_name || ""
      : suppliers.find((s) => s.id === supplierId)?.name || "";
  const filteredSuppliers = suppliers.filter((s) =>
    String(s.name || "")
      .toLowerCase()
      .includes(supplierQuery.trim().toLowerCase()),
  );

  const openSuppliers = () => {
    if (supplierOpen) return;
    setSupplierQuery("");
    setSupplierOpen(true);
  };

  const pickSupplier = (id) => {
    setSupplierId(id);
    setSupplierOpen(false);
  };

  const onSupplierKey = (e) => {
    if (e.key === "Escape") setSupplierOpen(false);
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (supplierOpen && filteredSuppliers[0])
      pickSupplier(filteredSuppliers[0].id);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setErr("");
    const cleanCode = code.trim();
    if (!cleanCode) return setErr("Kode PO wajib diisi.");
    if (!supplierName) return setErr("Supplier wajib dipilih.");
    if (!date) return setErr("Tanggal PO wajib diisi.");
    if (date > today) return setErr("Tanggal PO tidak boleh di masa depan.");
    const count = Number(unitCount);
    if (!Number.isInteger(count) || count <= 0)
      return setErr("Jumlah unit harus bilangan bulat lebih dari 0.");

    setSaving(true);
    try {
      await onSave({
        code: cleanCode,
        date: new Date(`${date}T00:00:00.000Z`).toISOString(),
        supplier_id: supplierId === "__legacy" ? null : supplierId,
        supplier_name: supplierName,
        unit_count: count,
        total_cost: Number(totalCost) || 0,
        status,
        payable: Number(payable) || 0,
        note: note.trim(),
      });
    } catch (err) {
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className={`w-full max-w-lg rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}
      >
        <div className="flex justify-between items-center">
          <h3 className="font-black text-lg">
            {isEdit ? "Edit Purchase Order" : "Tambah Purchase Order"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup"
          >
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Kode PO
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="PO-2026-003"
              className={fieldCls}
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              className={fieldCls}
              required
            />
          </div>
        </div>
        <div
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
              setSupplierOpen(false);
          }}
        >
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
            Supplier
          </label>
          <input
            value={supplierOpen ? supplierQuery : supplierName}
            onChange={(e) => {
              setSupplierQuery(e.target.value);
              setSupplierOpen(true);
            }}
            onFocus={openSuppliers}
            onClick={openSuppliers}
            onKeyDown={onSupplierKey}
            placeholder="Cari supplier..."
            aria-label="Cari supplier"
            autoComplete="off"
            className={fieldCls}
          />
          {supplierOpen && (
            <div className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/15 ag-scroll">
              {filteredSuppliers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickSupplier(s.id)}
                  className={`block w-full text-left px-3 py-2 text-xs hover:bg-[#D4AF37]/20 ${s.id === supplierId ? "text-[#D4AF37] font-bold" : ""}`}
                >
                  {s.name}
                </button>
              ))}
              {filteredSuppliers.length === 0 && (
                <p className="px-3 py-2 text-xs opacity-60">
                  Supplier tidak ditemukan.
                </p>
              )}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Jumlah Unit
            </label>
            <input
              type="number"
              min="1"
              value={unitCount}
              onChange={(e) => setUnitCount(e.target.value)}
              className={fieldCls}
              required
            />
          </div>
          <div>
            <label htmlFor="po-status-select" className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Status PO
            </label>
            <Select
              id="po-status-select"
              value={status}
              onChange={setStatus}
              options={[
                { value: "ORDERED", label: "ORDERED" },
                { value: "PARTIAL", label: "PARTIAL" },
                { value: "RECEIVED", label: "RECEIVED" },
                { value: "CANCELLED", label: "CANCELLED" },
              ]}
              dark={dark}
              className="rounded-xl"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Total Biaya
            </label>
            <RupiahInput
              value={totalCost}
              onChange={setTotalCost}
              dark={dark}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
              Hutang / Payable
            </label>
            <RupiahInput
              value={payable}
              onChange={setPayable}
              dark={dark}
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
            Catatan
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan PO"
            className={fieldCls}
          />
        </div>
        {err && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs"
          >
            {err}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl border border-white/15 text-xs disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}
