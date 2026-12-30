import { useContext, useState } from "react";
import { Edit3, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { formatRp } from "../lib/format.js";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { AppContext } from "../context/AppContext.jsx";

const TABS = [
  ["sellers", "Sellers", "seller", "Seller"],
  ["suppliers", "Suppliers", "supplier", "Supplier"],
  ["customers", "Customers", "customer", "Customer"],
];

export default function MasterDataPage() {
  const {
    dark,
    db,
    masterSubTab,
    setMasterSubTab,
    setMasterModal,
    isSuperAdmin,
    card,
    subText,
    inputCls,
    handleToggleSellerGroup,
    handleDeleteMaster,
    handleToggleSellerActive,
  } = useContext(AppContext);
  const [query, setQuery] = useState("");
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

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const th = `whitespace-nowrap px-4 py-3 text-left text-xs font-medium ${subText}`;
  const td = "whitespace-nowrap px-4 py-3";
  const small = `h-8 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold ${line} ${hover}`;
  const icon = `flex h-9 w-9 items-center justify-center rounded-lg ${hover}`;

  const [, , type, singular] =
    TABS.find(([id]) => id === masterSubTab) || TABS[0];
  const lists = {
    sellers: db.users.filter((u) => u.role === "seller"),
    suppliers: db.suppliers,
    customers: db.customers,
  };
  const q = query.trim().toLowerCase();
  const rows = (lists[masterSubTab] || []).filter(
    (x) =>
      !q ||
      `${x.name} ${x.username || ""} ${x.phone || ""}`
        .toLowerCase()
        .includes(q),
  );

  const heads =
    {
      sellers: ["Nama", "Grup", "Target Margin", "Status"],
      suppliers: ["Supplier", "Alamat", "Status", "Catatan"],
      customers: ["Nama", "Alamat"],
    }[masterSubTab] || [];

  const person = (name, sub) => (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-sm font-semibold text-[#D4AF37]">
        {(name || "?").charAt(0).toUpperCase()}
      </span>
      <div>
        <div className="whitespace-nowrap font-semibold">{name}</div>
        <div className={`whitespace-nowrap text-xs ${subText}`}>
          {sub || "-"}
        </div>
      </div>
    </div>
  );
  const long = (text) => (
    <div className="max-w-[16rem] truncate" title={text || ""}>
      {text || "-"}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className={`flex gap-5 overflow-x-auto border-b ${line}`}>
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMasterSubTab(id);
              setQuery("");
            }}
            aria-pressed={masterSubTab === id}
            className={`h-10 shrink-0 border-b-2 text-sm ${masterSubTab === id ? "border-[#D4AF37] font-semibold" : `border-transparent ${subText}`}`}
          >
            {label}{" "}
            <span className={`ml-1 text-xs tabular-nums ${subText}`}>
              {lists[id].length}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className={`absolute left-3 top-1/2 -translate-y-1/2 ${subText}`}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari"
            placeholder={`Cari ${singular.toLowerCase()}`}
            className={`h-10 w-full rounded-lg pl-9 pr-3 text-sm outline-none ${inputCls}`}
          />
        </div>
        <div className="flex-1" />
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setMasterModal({ type, item: null })}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-sm font-semibold text-black"
          >
            <Plus size={15} /> Tambah {singular}
          </button>
        )}
      </div>

      <div className={`overflow-x-auto ag-scroll rounded-xl ${card}`}>
        <table className="w-full text-sm">
          <thead className={`border-b ${line}`}>
            <tr>
              {heads.map((h) => (
                <th key={h} scope="col" className={th}>
                  {h}
                </th>
              ))}
              {isSuperAdmin && (
                <th scope="col" className={`${th} text-right`}>
                  Aksi
                </th>
              )}
            </tr>
          </thead>
          <tbody className={`divide-y ${divide}`}>
            {rows.map((x) => (
              <tr key={x.id} className={hover}>
                {masterSubTab === "sellers" && (
                  <>
                    <td className={td}>{person(x.name, `@${x.username}`)}</td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            x.seller_group === "Core Team"
                              ? "font-semibold text-[#D4AF37]"
                              : ""
                          }
                        >
                          {x.seller_group}
                        </span>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(`group-${x.id}`, () =>
                                handleToggleSellerGroup(x.id),
                              )
                            }
                            disabled={actionLoading[`group-${x.id}`]}
                            className={`${small} inline-flex items-center gap-1 disabled:opacity-50`}
                          >
                            {actionLoading[`group-${x.id}`] && (
                              <Loader2 size={12} className="animate-spin" />
                            )}
                            Ganti
                          </button>
                        )}
                      </div>
                    </td>
                    <td className={`${td} tabular-nums`}>
                      {formatRp(x.target_margin)}
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={x.active ? "ACTIVE" : "INACTIVE"}
                        />
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(`active-${x.id}`, () =>
                                handleToggleSellerActive(x.id),
                              )
                            }
                            disabled={actionLoading[`active-${x.id}`]}
                            className={`${small} ${x.active ? "text-red-400" : "text-emerald-500"} inline-flex items-center gap-1 disabled:opacity-50`}
                          >
                            {actionLoading[`active-${x.id}`] && (
                              <Loader2 size={12} className="animate-spin" />
                            )}
                            {x.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        )}
                      </div>
                    </td>
                  </>
                )}
                {masterSubTab === "suppliers" && (
                  <>
                    <td className={td}>{person(x.name, x.phone)}</td>
                    <td className="px-4 py-3">{long(x.address)}</td>
                    <td className={td}>
                      <StatusBadge status={x.status || "ACTIVE"} />
                    </td>
                    <td className={`px-4 py-3 ${subText}`}>{long(x.note)}</td>
                  </>
                )}
                {masterSubTab === "customers" && (
                  <>
                    <td className={td}>{person(x.name, x.phone)}</td>
                    <td className="px-4 py-3">{long(x.address)}</td>
                  </>
                )}
                {isSuperAdmin && (
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setMasterModal({ type, item: x })}
                        className={icon}
                        title={`Edit ${singular}`}
                        aria-label={`Edit ${x.name}`}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(`delete-${x.id}`, () =>
                            handleDeleteMaster(type, x),
                          )
                        }
                        disabled={actionLoading[`delete-${x.id}`]}
                        className={`${icon} hover:text-red-400 disabled:opacity-50`}
                        title={`Hapus ${singular}`}
                        aria-label={`Hapus ${x.name}`}
                      >
                        {actionLoading[`delete-${x.id}`] ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className={`p-8 text-center text-sm ${subText}`}>
            {q
              ? "Nggak ada yang cocok."
              : `Belum ada ${singular.toLowerCase()}.`}
          </p>
        )}
      </div>
    </div>
  );
}
