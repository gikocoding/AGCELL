import { useContext } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { formatRp } from '../lib/format.js';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { AppContext } from '../context/AppContext.jsx';

export default function MasterDataPage() {
  const {
    dark,
    db,
    masterSubTab,
    setMasterSubTab,
    setMasterModal,
    isSuperAdmin,
    card,
    handleToggleSellerGroup,
    handleDeleteMaster,
    handleToggleSellerActive,
  } = useContext(AppContext);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            ["sellers", "Sellers"],
            ["suppliers", "Suppliers"],
            ["customers", "Customers"],
          ].map(([t, lbl]) => (
            <button
              key={t}
              onClick={() => setMasterSubTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${masterSubTab === t ? "bg-[#D4AF37] text-black" : card}`}
            >
              {lbl}
            </button>
          ))}
        </div>
        {isSuperAdmin && (
          <button
            onClick={() =>
              setMasterModal({
                type:
                  masterSubTab === "sellers"
                    ? "seller"
                    : masterSubTab === "suppliers"
                      ? "supplier"
                      : "customer",
                item: null,
              })
            }
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black text-xs font-bold flex items-center gap-1.5"
          >
            <Plus size={14} /> Tambah{" "}
            {masterSubTab === "sellers"
              ? "Seller"
              : masterSubTab === "suppliers"
                ? "Supplier"
                : "Customer"}
          </button>
        )}
      </div>
      {masterSubTab === "sellers" && (
        <div className={`rounded-2xl overflow-hidden ${card}`}>
          <div className="overflow-x-auto ag-scroll">
            <table className="w-full text-xs text-left">
              <thead
                className={dark ? "bg-white/5 text-zinc-400" : "bg-zinc-100"}
              >
                <tr>
                  <th className="p-3">Nama</th>
                  <th className="p-3">Username</th>
                  <th className="p-3">Grup & Akses Katalog</th>
                  <th className="p-3">Target Margin</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Ubah Grup</th>
                  {isSuperAdmin && <th className="p-3">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {db.users
                  .filter((u) => u.role === "seller")
                  .map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-bold">{u.name}</td>
                      <td className="p-3 font-mono text-[#D4AF37]">
                        {u.username}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.seller_group === "Core Team" ? "bg-[#CFA856]/20 text-[#F5D061]" : "bg-emerald-500/20 text-emerald-400"}`}
                        >
                          {u.seller_group}
                        </span>
                      </td>
                      <td className="p-3">{formatRp(u.target_margin)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            status={u.active ? "ACTIVE" : "INACTIVE"}
                          />
                          {isSuperAdmin && (
                            <button
                              onClick={() => handleToggleSellerActive(u.id)}
                              className={`px-2.5 py-1 rounded-lg text-white text-[10px] font-bold ${u.active ? "bg-red-600" : "bg-emerald-600"}`}
                            >
                              {u.active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleToggleSellerGroup(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-bold"
                          >
                            Switch Grup
                          </button>
                        )}
                      </td>
                      {isSuperAdmin && (
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                setMasterModal({ type: "seller", item: u })
                              }
                              className="p-2 rounded-lg hover:bg-white/10 text-sky-400"
                              title="Edit Seller"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteMaster("seller", u)}
                              className="p-2 rounded-lg hover:bg-white/10 text-red-400"
                              title="Hapus Seller"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {masterSubTab === "suppliers" && (
        <div className={`rounded-2xl overflow-hidden ${card}`}>
          <div className="overflow-x-auto ag-scroll">
            <table className="w-full text-xs text-left">
              <thead className={dark ? "bg-white/5" : "bg-zinc-100"}>
                <tr>
                  <th className="p-3">Supplier</th>
                  <th className="p-3">Telepon</th>
                  <th className="p-3">Alamat</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Catatan</th>
                  {isSuperAdmin && <th className="p-3">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {db.suppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-bold">{s.name}</td>
                    <td className="p-3 font-mono">{s.phone}</td>
                    <td className="p-3">{s.address}</td>
                    <td className="p-3">
                      <StatusBadge status={s.status || "ACTIVE"} />
                    </td>
                    <td className="p-3 opacity-75">{s.note}</td>
                    {isSuperAdmin && (
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              setMasterModal({ type: "supplier", item: s })
                            }
                            className="p-2 rounded-lg hover:bg-white/10 text-sky-400"
                            title="Edit Supplier"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteMaster("supplier", s)}
                            className="p-2 rounded-lg hover:bg-white/10 text-red-400"
                            title="Hapus Supplier"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {masterSubTab === "customers" && (
        <div className={`rounded-2xl overflow-hidden ${card}`}>
          <div className="overflow-x-auto ag-scroll">
            <table className="w-full text-xs text-left">
              <thead className={dark ? "bg-white/5" : "bg-zinc-100"}>
                <tr>
                  <th className="p-3">Nama</th>
                  <th className="p-3">Telepon</th>
                  <th className="p-3">Alamat</th>
                  {isSuperAdmin && <th className="p-3">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {db.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 font-bold">{c.name}</td>
                    <td className="p-3 font-mono">{c.phone}</td>
                    <td className="p-3">{c.address}</td>
                    {isSuperAdmin && (
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              setMasterModal({ type: "customer", item: c })
                            }
                            className="p-2 rounded-lg hover:bg-white/10 text-sky-400"
                            title="Edit Customer"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteMaster("customer", c)}
                            className="p-2 rounded-lg hover:bg-white/10 text-red-400"
                            title="Hapus Customer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
