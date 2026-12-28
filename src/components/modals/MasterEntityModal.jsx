import { useState } from 'react';
import { X } from 'lucide-react';
import RupiahInput from '../ui/RupiahInput.jsx';

export default function MasterEntityModal({ dark, inputCls, card, type, item, existingUsers = [], onClose, onSave }) {
  const isEdit = !!item;
  const label = type === 'seller' ? 'Seller' : type === 'supplier' ? 'Supplier' : 'Customer';
  const [name, setName] = useState(item?.name || '');
  const [username, setUsername] = useState(item?.username || '');
  const [password, setPassword] = useState('');
  const [sellerGroup, setSellerGroup] = useState(item?.seller_group || 'Regular Seller');
  const [targetMargin, setTargetMargin] = useState(item?.target_margin || 0);
  const [phone, setPhone] = useState(item?.phone || '');
  const [address, setAddress] = useState(item?.address || '');
  const [status, setStatus] = useState(item?.status || 'ACTIVE');
  const [note, setNote] = useState(item?.note || '');
  const [err, setErr] = useState('');
  const fieldCls = `w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`;

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    const cleanName = name.trim();
    if (!cleanName) return setErr('Nama wajib diisi.');
    if (type === 'seller') {
      const cleanUser = username.trim();
      if (!cleanUser) return setErr('Username wajib diisi.');
      const duplicate = existingUsers.some(u => u.id !== item?.id && String(u.username || '').toLowerCase() === cleanUser.toLowerCase());
      if (duplicate) return setErr('Username sudah digunakan akun lain.');
      if (isEdit && item?.role !== 'seller') return setErr('Akun ini bukan seller.');
      if (!isEdit && password.trim().length < 4) return setErr('Password minimal 4 karakter.');
      onSave({
        name: cleanName, username: cleanUser, password: password.trim(),
        seller_group: sellerGroup, target_margin: Number(targetMargin) || 0,
      });
      return;
    }
    if (type === 'supplier') {
      onSave({ name: cleanName, phone: phone.trim(), address: address.trim(), status, note: note.trim() });
      return;
    }
    onSave({ name: cleanName, phone: phone.trim(), address: address.trim() });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form onSubmit={submit} className={`w-full max-w-lg rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}>
        <div className="flex justify-between items-center">
          <h3 className="font-black text-lg">{isEdit ? 'Edit' : 'Tambah'} {label}</h3>
          <button type="button" onClick={onClose}><X size={20} /></button>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Nama Lengkap</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Nama" className={fieldCls} required />
        </div>
        {type === 'seller' && (
          <>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Username</label>
              <input value={username} onChange={e => setUsername(e.target.value)} placeholder="username" className={fieldCls} required />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Password {isEdit ? '(kosongkan jika tidak diubah)' : ''}</label>
              <input value={password} onChange={e => setPassword(e.target.value)} placeholder={isEdit ? 'Password baru (opsional)' : 'Minimal 4 karakter'} className={fieldCls} required={!isEdit} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Grup Seller</label>
                <select value={sellerGroup} onChange={e => setSellerGroup(e.target.value)} className={fieldCls}>
                  <option value="Regular Seller">Regular Seller (iBox & Bea Cukai)</option>
                  <option value="Core Team">Core Team (Semua Kategori)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Target Margin</label>
                <RupiahInput value={targetMargin} onChange={setTargetMargin} dark={dark} className={inputCls} />
              </div>
            </div>
          </>
        )}
        {type === 'supplier' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Telepon</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="021-xxxx" className={fieldCls} />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Status</label>
                <select value={status} onChange={e => setStatus(e.target.value)} className={fieldCls}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Alamat</label>
              <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Kota / alamat" className={fieldCls} />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Catatan</label>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="Catatan supplier" className={fieldCls} />
            </div>
          </>
        )}
        {type === 'customer' && (
          <>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Telepon</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="0812-xxxx" className={fieldCls} />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide opacity-75 mb-1">Alamat</label>
              <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Kota / alamat" className={fieldCls} />
            </div>
          </>
        )}
        {err && <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">{err}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-white/15 text-xs">Batal</button>
          <button type="submit" className="px-5 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold">Simpan</button>
        </div>
      </form>
    </div>
  );
}
