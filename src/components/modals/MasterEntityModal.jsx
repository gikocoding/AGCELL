import { useState } from "react";
import { Loader2, X } from "lucide-react";
import RupiahInput from "../ui/RupiahInput.jsx";
import Select from "../ui/Select.jsx";

const isValidPhone = (value) =>
  /^(\+62|62|0)\d{7,13}$/.test(value.replace(/[\s\-().]/g, ""));

const passwordStrength = (value) => {
  const score = [
    value.length >= 8,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /\d/.test(value),
    /[^A-Za-z0-9]/.test(value),
  ].filter(Boolean).length;
  if (value.length < 4 || score <= 1)
    return { label: "Lemah", width: "w-1/3", color: "bg-red-500" };
  if (score <= 2)
    return { label: "Sedang", width: "w-2/3", color: "bg-yellow-500" };
  return { label: "Kuat", width: "w-full", color: "bg-green-500" };
};

export default function MasterEntityModal({
  dark,
  inputCls,
  card,
  type,
  item,
  existingUsers = [],
  onClose,
  onSave,
}) {
  const isEdit = !!item;
  const label =
    type === "seller"
      ? "Seller"
      : type === "supplier"
        ? "Supplier"
        : "Customer";
  const [name, setName] = useState(item?.name || "");
  const [username, setUsername] = useState(item?.username || "");
  const [password, setPassword] = useState("");
  const [sellerGroup, setSellerGroup] = useState(
    item?.seller_group || "Regular Seller",
  );
  const [targetMargin, setTargetMargin] = useState(item?.target_margin || 0);
  const [phone, setPhone] = useState(item?.phone || "");
  const [address, setAddress] = useState(item?.address || "");
  const [status, setStatus] = useState(item?.status || "ACTIVE");
  const [note, setNote] = useState(item?.note || "");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const fieldCls = `w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`;

  const cleanUser = username.trim();
  const duplicateUser =
    type === "seller" &&
    cleanUser !== "" &&
    existingUsers.some(
      (u) =>
        u.id !== item?.id &&
        String(u.username || "").toLowerCase() === cleanUser.toLowerCase(),
    );
  const invalidPhone =
    type !== "seller" && phone.trim() !== "" && !isValidPhone(phone);
  const cleanPassword = password.trim();
  const strength = passwordStrength(cleanPassword);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setErr("");
    const cleanName = name.trim();
    if (!cleanName) return setErr("Nama wajib diisi.");

    let payload;
    if (type === "seller") {
      if (!cleanUser) return setErr("Username wajib diisi.");
      if (duplicateUser) return setErr("Username sudah digunakan akun lain.");
      if (isEdit && item?.role !== "seller")
        return setErr("Akun ini bukan seller.");
      if ((!isEdit || cleanPassword) && cleanPassword.length < 4)
        return setErr("Password minimal 4 karakter.");
      payload = {
        name: cleanName,
        username: cleanUser,
        password: cleanPassword,
        seller_group: sellerGroup,
        target_margin: Number(targetMargin) || 0,
      };
    } else {
      if (invalidPhone) return setErr("Format nomor telepon tidak valid.");
      payload = {
        name: cleanName,
        phone: phone.trim(),
        address: address.trim(),
      };
      if (type === "supplier")
        Object.assign(payload, { status, note: note.trim() });
    }

    setSaving(true);
    try {
      await onSave(payload);
    } catch (err) {
    } finally {
      setSaving(false);
    }
  };

  const phoneError = invalidPhone && (
    <p className="text-[11px] text-red-500 mt-1">
      Contoh: 0812-3456-7890 atau 021-1234567
    </p>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className={`w-full max-w-lg rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}
      >
        <div className="flex justify-between items-center">
          <h3 className="font-black text-lg">
            {isEdit ? "Edit" : "Tambah"} {label}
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
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
            Nama Lengkap
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama"
            className={fieldCls}
            required
          />
        </div>
        {type === "seller" && (
          <>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Username
              </label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className={fieldCls}
                required
              />
              {duplicateUser && (
                <p className="text-[11px] text-red-500 mt-1">
                  Username sudah digunakan akun lain.
                </p>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Password {isEdit ? "(kosongkan jika tidak diubah)" : ""}
              </label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isEdit ? "Password baru (opsional)" : "Minimal 4 karakter"
                }
                className={fieldCls}
                required={!isEdit}
              />
              {cleanPassword && (
                <div className="mt-1.5">
                  <div className="h-1 rounded-full bg-white/10">
                    <div
                      className={`h-1 rounded-full ${strength.width} ${strength.color}`}
                    />
                  </div>
                  <p className="text-[11px] opacity-75 mt-1">
                    Kekuatan password: {strength.label}
                  </p>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="seller-group-select" className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                  Grup Seller
                </label>
                <Select
                  id="seller-group-select"
                  value={sellerGroup}
                  onChange={setSellerGroup}
                  options={[
                    { value: "Regular Seller", label: "Regular Seller (iBox & Bea Cukai)" },
                    { value: "Core Team", label: "Core Team (Semua Kategori)" },
                  ]}
                  dark={dark}
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                  Target Margin
                </label>
                <RupiahInput
                  value={targetMargin}
                  onChange={setTargetMargin}
                  dark={dark}
                  className={inputCls}
                />
              </div>
            </div>
          </>
        )}
        {type === "supplier" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                  Telepon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="021-xxxx"
                  className={fieldCls}
                />
                {phoneError}
              </div>
              <div>
                <label htmlFor="supplier-status-select" className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                  Status
                </label>
                <Select
                  id="supplier-status-select"
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: "ACTIVE", label: "ACTIVE" },
                    { value: "INACTIVE", label: "INACTIVE" },
                  ]}
                  dark={dark}
                  className="rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Alamat
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Kota / alamat"
                className={fieldCls}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Catatan
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan supplier"
                className={fieldCls}
              />
            </div>
          </>
        )}
        {type === "customer" && (
          <>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Telepon
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812-xxxx"
                className={fieldCls}
              />
              {phoneError}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">
                Alamat
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Kota / alamat"
                className={fieldCls}
              />
            </div>
          </>
        )}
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
