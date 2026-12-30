import { useState, useMemo } from "react";
import { Loader2, Smartphone, X } from "lucide-react";
import {
  ALL_OP_IDS,
  BEA_CUKAI_REG_OPTIONS,
  IBOX_REGION_CODES,
  LOCKED_CARRIER_OPTIONS,
  SIM_LOCKED_LABEL,
  SIM_UNLOCKED_LABEL,
  VISIBILITY_OPTIONS,
} from "../../constants/index.js";
import { APPLE_CATALOG, SERIES_LIST } from "../../data/appleCatalog.js";
import { analyzeImeiLuhn } from "../../lib/imei.js";
import {
  isSimLockedStatus,
  requiresSimAndActivation,
} from "../../lib/unitRules.js";
import ImeiInputWithCorrection from "../ui/ImeiInputWithCorrection.jsx";
import OperatorMultiSelect from "../ui/OperatorMultiSelect.jsx";
import RupiahInput from "../ui/RupiahInput.jsx";
import Select from "../ui/Select.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import { useConfirm } from "../../hooks/useConfirm.js";

export default function UnitFormModal({
  dark,
  inputCls,
  card,
  editingUnit,
  existingUnits,
  isSeller,
  onClose,
  onSave,
}) {
  const initSeries = editingUnit?.series || "iPhone 13";
  const initModel =
    editingUnit?.model || Object.keys(APPLE_CATALOG[initSeries])[0];
  const initSpec = APPLE_CATALOG[initSeries][initModel];
  const [category, setCategory] = useState(editingUnit?.category || "iBox");
  const [regionCode, setRegionCode] = useState(
    editingUnit?.region_code || "PA/A",
  );
  const [series, setSeries] = useState(initSeries);
  const [model, setModel] = useState(initModel);
  const [color, setColor] = useState(editingUnit?.color || initSpec.colors[0]);
  const [storage, setStorage] = useState(
    editingUnit?.storage || initSpec.storages[0],
  );
  const [imei1, setImei1] = useState(editingUnit?.imei_1 || "");
  const [imeiRegStatus, setImeiRegStatus] = useState(
    editingUnit?.imei_reg_status || "RESMI BEACUKAI",
  );
  const [simStatus, setSimStatus] = useState(
    editingUnit?.sim_status || SIM_LOCKED_LABEL,
  );
  const [lockedCarrier, setLockedCarrier] = useState(
    editingUnit?.locked_carrier || "AT&T",
  );
  const [conn, setConn] = useState(
    editingUnit?.current_connectivity || ["ALL OPERATOR", ...ALL_OP_IDS],
  );
  const [visibility, setVisibility] = useState(
    editingUnit?.visibility || "Tampil ke Seller",
  );
  const [modal, setModal] = useState(editingUnit?.capital_cost || 5000000);
  const [setor, setSetor] = useState(editingUnit?.official_setor || 6500000);
  const [post, setPost] = useState(editingUnit?.posting_price || 7000000);
  const [minP, setMinP] = useState(editingUnit?.minimum_price || 6200000);
  const [bh, setBh] = useState(editingUnit?.battery_health ?? 95);
  const [condition, setCondition] = useState(
    editingUnit?.condition || "Like New (99%)",
  );
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { confirm, confirmState, handleConfirm, handleCancel } = useConfirm();

  const snapshot = JSON.stringify([
    category,
    regionCode,
    series,
    model,
    color,
    storage,
    imei1,
    imeiRegStatus,
    simStatus,
    lockedCarrier,
    conn,
    visibility,
    modal,
    setor,
    post,
    minP,
    condition,
    bh,
  ]);
  const [initialSnapshot] = useState(snapshot);

  const spec = APPLE_CATALOG[series]?.[model] || {
    colors: ["Black"],
    storages: ["128GB"],
  };
  const needsSim = requiresSimAndActivation({
    category,
    imei_reg_status: imeiRegStatus,
  });

  const errors = {
    regionCode: !regionCode.trim(),
    imei: !analyzeImeiLuhn(imei1).valid,
    modal: !isSeller && !(Number(modal) > 0),
    setor: !(Number(setor) > 0),
    post: !(Number(post) > 0),
    minP: !(Number(minP) > 0),
    condition: !condition.trim(),
    bh: !(Number(bh) >= 1 && Number(bh) <= 100),
  };
  const hasError = Object.values(errors).some(Boolean);
  const mark = (key) =>
    submitted && errors[key] ? "rounded-xl ring-2 ring-red-500" : "";

  const handleClose = async () => {
    if (saving) return;
    if (snapshot !== initialSnapshot) {
      const ok = await confirm({
        title: "Tutup Form",
        message: "Ada perubahan yang belum disimpan. Tutup form?",
        confirmLabel: "Tutup",
        variant: "danger",
      });
      if (!ok) return;
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (hasError) return;
    setSaving(true);
    try {
      await onSave({
        series,
        model,
        color,
        storage,
        category,
        region_code: regionCode.trim(),
        imei_1: imei1,
        imei_reg_status: category === "Bea Cukai" ? imeiRegStatus : null,
        sim_status:
          category === "WiFi Only"
            ? "NOT APPLICABLE"
            : needsSim
              ? simStatus
              : null,
        locked_carrier:
          needsSim && isSimLockedStatus(simStatus) ? lockedCarrier : "",
        current_connectivity:
          category === "WiFi Only" ? ["WiFi Only"] : needsSim ? conn : [],
        visibility,
        capital_cost: isSeller ? 0 : modal,
        official_setor: setor,
        posting_price: post,
        minimum_price: minP,
        battery_health: Number(bh),
        condition: condition.trim(),
      });
    } catch (err) {
    } finally {
      setSaving(false);
    }
  };

  const labelCls =
    "block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1";

  const seriesOptions = useMemo(
    () => SERIES_LIST.map((s) => ({ value: s, label: s })),
    []
  );

  const categoryOptions = useMemo(() => [
    { value: "iBox", label: "iBox" },
    { value: "Bea Cukai", label: "Bea Cukai" },
    { value: "Inter", label: "Inter" },
    { value: "WiFi Only", label: "WiFi Only" },
  ], []);

  const regionCodeOptions = useMemo(
    () => IBOX_REGION_CODES.map((r) => ({ value: r.code, label: r.label })),
    []
  );

  const imeiRegOptions = useMemo(
    () => BEA_CUKAI_REG_OPTIONS.map((o) => ({ value: o, label: o })),
    []
  );

  const modelOptions = useMemo(
    () => Object.keys(APPLE_CATALOG[series]).map((m) => ({ value: m, label: m })),
    [series]
  );

  const colorOptions = useMemo(
    () => spec.colors.map((c) => ({ value: c, label: c })),
    [spec.colors]
  );

  const storageOptions = useMemo(
    () => spec.storages.map((st) => ({ value: st, label: st })),
    [spec.storages]
  );

  const simStatusOptions = useMemo(() => [
    { value: SIM_LOCKED_LABEL, label: SIM_LOCKED_LABEL },
    { value: SIM_UNLOCKED_LABEL, label: SIM_UNLOCKED_LABEL },
  ], []);

  const carrierOptions = useMemo(
    () => LOCKED_CARRIER_OPTIONS.map((c) => ({ value: c, label: c })),
    []
  );

  const visibilityOptions = useMemo(
    () => VISIBILITY_OPTIONS.map((v) => ({ value: v, label: v })),
    []
  );

  const handleSeriesChange = (newSeries) => {
    setSeries(newSeries);
    const m = Object.keys(APPLE_CATALOG[newSeries])[0];
    setModel(m);
    setColor(APPLE_CATALOG[newSeries][m].colors[0]);
    setStorage(APPLE_CATALOG[newSeries][m].storages[0]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form
        noValidate
        onSubmit={handleSubmit}
        className={`w-full max-w-2xl rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}
      >
        <div className="flex justify-between items-center">
          <h3 className="font-black text-lg">
            {editingUnit ? "Edit Unit iPhone" : "Tambah Unit iPhone"}
          </h3>
          <button type="button" onClick={handleClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            dark={dark}
            ariaLabel="Kategori"
            className="rounded-xl text-xs"
          />
          <div className={`grid ${mark("regionCode")}`}>
            {category === "iBox" ? (
              <Select
                value={regionCode}
                onChange={setRegionCode}
                options={regionCodeOptions}
                dark={dark}
                ariaLabel="Region Code"
                className="rounded-xl text-xs"
              />
            ) : (
              <input
                value={regionCode}
                onChange={(e) => setRegionCode(e.target.value)}
                placeholder="LL/A, ZP/A..."
                className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}
              />
            )}
          </div>
        </div>
        {category === "Bea Cukai" && (
          <Select
            value={imeiRegStatus}
            onChange={setImeiRegStatus}
            options={imeiRegOptions}
            dark={dark}
            ariaLabel="Status Registrasi IMEI"
            className="w-full rounded-xl text-xs"
          />
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Select
            icon={Smartphone}
            value={series}
            onChange={handleSeriesChange}
            options={seriesOptions}
            dark={dark}
            ariaLabel="Seri iPhone"
            className="rounded-xl text-xs px-2"
          />
          <Select
            value={model}
            onChange={setModel}
            options={modelOptions}
            dark={dark}
            ariaLabel="Model"
            className="rounded-xl text-xs px-2"
          />
          <Select
            value={color}
            onChange={setColor}
            options={colorOptions}
            dark={dark}
            ariaLabel="Warna"
            className="rounded-xl text-xs px-2"
          />
          <Select
            value={storage}
            onChange={setStorage}
            options={storageOptions}
            dark={dark}
            ariaLabel="Storage"
            className="rounded-xl text-xs px-2"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Kondisi *</label>
            <div className={`grid ${mark("condition")}`}>
              <input
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Battery Health (%) *</label>
            <div className={`grid ${mark("bh")}`}>
              <input
                type="number"
                min="1"
                max="100"
                value={bh}
                onChange={(e) => setBh(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}
              />
            </div>
          </div>
        </div>
        <div className={mark("imei")}>
          <ImeiInputWithCorrection
            label="IMEI 1"
            value={imei1}
            onChange={setImei1}
            required
            existingUnits={existingUnits}
            excludeUnitId={editingUnit?.id}
            dark={dark}
          />
        </div>
        {imei1 && errors.imei && (
          <p className="text-[11px] text-red-500">IMEI tidak valid.</p>
        )}
        {needsSim && (
          <div className="p-3 rounded-xl border border-white/10 space-y-2">
            <Select
              value={simStatus}
              onChange={setSimStatus}
              options={simStatusOptions}
              dark={dark}
              ariaLabel="Status SIM"
              className="w-full rounded-xl text-xs"
            />
            {isSimLockedStatus(simStatus) && (
              <Select
                value={lockedCarrier}
                onChange={setLockedCarrier}
                options={carrierOptions}
                dark={dark}
                ariaLabel="Locked Carrier"
                className="w-full rounded-xl text-xs border-[#D4AF37]"
              />
            )}
            <OperatorMultiSelect value={conn} onChange={setConn} dark={dark} />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {!isSeller && (
            <div>
              <label className={labelCls}>Modal Unit (HPP) *</label>
              <div className={mark("modal")}>
                <RupiahInput
                  value={modal}
                  onChange={setModal}
                  dark={dark}
                  className={inputCls}
                />
              </div>
            </div>
          )}
          <div>
            <label className={labelCls}>Setor Resmi *</label>
            <div className={mark("setor")}>
              <RupiahInput
                value={setor}
                onChange={setSetor}
                dark={dark}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Harga Posting *</label>
            <div className={mark("post")}>
              <RupiahInput
                value={post}
                onChange={setPost}
                dark={dark}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Harga Minimum *</label>
            <div className={mark("minP")}>
              <RupiahInput
                value={minP}
                onChange={setMinP}
                dark={dark}
                className={inputCls}
              />
            </div>
          </div>
        </div>
        {submitted && hasError && (
          <p role="alert" className="text-xs text-red-500">
            Lengkapi field yang ditandai merah.
          </p>
        )}
        <div className="flex justify-between items-center gap-2 pt-2">
          <Select
            value={visibility}
            onChange={setVisibility}
            options={visibilityOptions}
            dark={dark}
            ariaLabel="Visibilitas"
            className="rounded-xl text-xs"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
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
        </div>
      </form>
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
