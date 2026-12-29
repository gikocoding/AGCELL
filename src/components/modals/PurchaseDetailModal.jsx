import { useContext, useEffect, useState } from 'react';
import { X, Plus, Trash2, Package, CreditCard } from 'lucide-react';
import { formatDate, formatRp } from '../../lib/format.js';
import StatusBadge from '../ui/StatusBadge.jsx';
import RupiahInput from '../ui/RupiahInput.jsx';
import { AppContext } from '../../context/AppContext.jsx';
import { purchasesAPI } from '../../services/api.js';
import { getApiErrorMessage } from '../../lib/backendAdapters.js';

export default function PurchaseDetailModal({ purchase, onClose, onRefresh }) {
  const { dark, card, subText, inputCls, db, isSuperAdmin, notify } = useContext(AppContext);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addUnitId, setAddUnitId] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('BANK');
  const [payNote, setPayNote] = useState('');
  const [showPayForm, setShowPayForm] = useState(false);

  useEffect(() => {
    loadDetail();
  }, [purchase.id]);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const data = await purchasesAPI.getById(purchase.id);
      setDetail(data);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal memuat detail purchase.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUnit = async () => {
    if (!addUnitId.trim()) return;
    try {
      await purchasesAPI.addUnit(purchase.id, addUnitId.trim());
      notify('Unit ditambahkan ke PO.');
      setAddUnitId('');
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menambahkan unit.'), 'error');
    }
  };

  const handleRemoveUnit = async (unitId) => {
    if (!window.confirm('Lepas unit dari PO ini?')) return;
    try {
      await purchasesAPI.removeUnit(purchase.id, unitId);
      notify('Unit dilepas dari PO.');
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal melepas unit.'), 'error');
    }
  };

  const handleMarkReceived = async () => {
    if (!window.confirm('Tandai PO ini sebagai RECEIVED?')) return;
    try {
      await purchasesAPI.markReceived(purchase.id);
      notify('PO ditandai RECEIVED.');
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal mark received.'), 'error');
    }
  };

  const handlePay = async () => {
    const amount = Number(payAmount);
    if (amount <= 0) {
      notify('Nominal pembayaran harus lebih dari 0.', 'error');
      return;
    }
    try {
      await purchasesAPI.pay(purchase.id, {
        payment_method: payMethod,
        amount,
        note: payNote.trim() || undefined,
      });
      notify('Pembayaran berhasil dicatat.');
      setShowPayForm(false);
      setPayAmount(0);
      setPayNote('');
      await loadDetail();
      onRefresh();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal mencatat pembayaran.'), 'error');
    }
  };

  const availableUnits = db.iphone_units.filter(
    (u) => !u.is_deleted && !u.batch_id && u.status !== "SOLD",
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        className={`w-full max-w-4xl rounded-3xl p-6 ${card} space-y-4 max-h-[90vh] overflow-y-auto ag-scroll`}
      >
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-black text-lg">Detail Purchase Order</h3>
            <p className={`text-xs ${subText} mt-0.5`}>{purchase.code}</p>
          </div>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
          </div>
        ) : detail ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Supplier
                </p>
                <p className="text-sm font-bold mt-1">{detail.supplier_name}</p>
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Tanggal
                </p>
                <p className="text-sm font-bold mt-1">
                  {formatDate(detail.date)}
                </p>
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Status
                </p>
                <div className="mt-1">
                  <StatusBadge status={detail.status} />
                </div>
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Unit Count
                </p>
                <p className="text-sm font-bold mt-1">{detail.unit_count}</p>
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Total Cost
                </p>
                <p className="text-sm font-bold mt-1">
                  {formatRp(detail.total_cost)}
                </p>
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}
                >
                  Payable
                </p>
                <p className="text-sm font-bold mt-1 text-red-400">
                  {formatRp(detail.payable)}
                </p>
              </div>
            </div>

            {detail.note && (
              <div
                className={`p-3 rounded-xl ${dark ? "bg-white/5" : "bg-zinc-50"}`}
              >
                <p
                  className={`text-[10px] font-bold uppercase tracking-wide ${subText} mb-1`}
                >
                  Catatan
                </p>
                <p className="text-xs">{detail.note}</p>
              </div>
            )}

            {isSuperAdmin &&
              (detail.status !== "RECEIVED" || Number(detail.payable) > 0) && (
                <div className="flex gap-2">
                  {detail.status !== "RECEIVED" && (
                    <button
                      onClick={handleMarkReceived}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Package size={14} /> Mark RECEIVED
                    </button>
                  )}
                  {Number(detail.payable) > 0 && (
                    <button
                      onClick={() => setShowPayForm(!showPayForm)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <CreditCard size={14} /> Bayar
                    </button>
                  )}
                </div>
              )}

            {showPayForm && (
              <div
                className={`p-4 rounded-xl ${dark ? "bg-white/5" : "bg-zinc-50"} space-y-3`}
              >
                <h4 className="font-bold text-sm">Catat Pembayaran</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className={`block text-[10px] font-bold uppercase tracking-wide ${subText} mb-1`}
                    >
                      Metode
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`}
                    >
                      <option value="BANK">BANK</option>
                      <option value="CASH">CASH</option>
                    </select>
                  </div>
                  <div>
                    <label
                      className={`block text-[10px] font-bold uppercase tracking-wide ${subText} mb-1`}
                    >
                      Nominal
                    </label>
                    <RupiahInput
                      value={payAmount}
                      onChange={setPayAmount}
                      dark={dark}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] font-bold uppercase tracking-wide ${subText} mb-1`}
                  >
                    Catatan
                  </label>
                  <input
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="TF ke supplier..."
                    className={`w-full px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handlePay}
                    className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold"
                  >
                    Simpan
                  </button>
                  <button
                    onClick={() => setShowPayForm(false)}
                    className="px-4 py-2 rounded-xl border border-white/15 text-xs"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Package size={16} /> Units in PO ({detail.units?.length || 0})
              </h4>

              {isSuperAdmin && (
                <div className="flex gap-2">
                  <select
                    value={addUnitId}
                    onChange={(e) => setAddUnitId(e.target.value)}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs outline-none ${inputCls}`}
                  >
                    <option value="">-- Pilih Unit untuk ditambahkan --</option>
                    {availableUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.model} - {u.imei_1} ({u.status})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddUnit}
                    disabled={!addUnitId}
                    className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
              )}

              <div
                className={`rounded-xl overflow-hidden ${dark ? "bg-white/5" : "bg-zinc-50"}`}
              >
                {!detail.units || detail.units.length === 0 ? (
                  <div className={`p-6 text-center text-xs ${subText}`}>
                    Belum ada unit dalam PO ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto ag-scroll">
                    <table className="w-full text-xs">
                      <thead className={dark ? "bg-white/5" : "bg-zinc-100"}>
                        <tr>
                          <th className="p-2 text-left">Model</th>
                          <th className="p-2 text-left">IMEI</th>
                          <th className="p-2 text-left">Status</th>
                          <th className="p-2 text-right">Capital Cost</th>
                          {isSuperAdmin && (
                            <th className="p-2 text-center">Aksi</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {detail.units.map((u) => (
                          <tr key={u.id}>
                            <td className="p-2 font-bold">{u.model}</td>
                            <td className="p-2 font-mono text-[11px]">
                              {u.imei_1}
                            </td>
                            <td className="p-2">
                              <StatusBadge status={u.status} />
                            </td>
                            <td className="p-2 text-right font-bold">
                              {formatRp(u.capital_cost)}
                            </td>
                            {isSuperAdmin && (
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => handleRemoveUnit(u.id)}
                                  className="p-1.5 rounded-lg hover:bg-white/10 text-red-400"
                                  title="Lepas unit"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className={`p-6 text-center text-xs ${subText}`}>
            Data tidak ditemukan.
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-white/15 text-xs"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
