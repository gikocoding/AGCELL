import { useContext, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { exportJson } from "../lib/export.js";
import { formatDateTime } from "../lib/format.js";
import { AppContext } from "../context/AppContext.jsx";

const PERMISSIONS = [
  [
    "regularOfficialOnly",
    "Regular Seller hanya produk resmi",
    "Hanya iBox dan Bea Cukai yang tampil.",
  ],
  [
    "coreAllCategories",
    "Core Team semua kategori",
    "iBox, Bea Cukai, Inter, dan WiFi Only.",
  ],
  ["adminCanExport", "Admin boleh export", "Export CSV dan cetak PDF."],
  [
    "sellerCanSubmitUnit",
    "Seller boleh ajukan unit",
    "Unit baru masuk sebagai PENDING.",
  ],
];

export default function SystemPage() {
  const {
    dark,
    db,
    systemSubTab,
    setSystemSubTab,
    handleSavePermission,
    isSuperAdmin,
    perms,
    card,
    subText,
  } = useContext(AppContext);

  const [openLog, setOpenLog] = useState(null);
  const [permLoading, setPermLoading] = useState({});

  const togglePermission = async (key, nextValue) => {
    if (permLoading[key]) return;
    setPermLoading((prev) => ({ ...prev, [key]: true }));
    try {
      await handleSavePermission(key, nextValue);
    } finally {
      setPermLoading((prev) => ({ ...prev, [key]: false }));
    }
  };
  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const th = `whitespace-nowrap px-4 py-3 text-left text-xs font-medium ${subText}`;
  const tabs = [
    ["users", "Akun", db.users.length],
    ["roles", "Role & Izin"],
    ["audit", "Audit Log", db.audit_logs.length],
    ...(isSuperAdmin ? [["backup", "Backup"]] : []),
  ];

  const table = (heads, rows, emptyText, extra = "") => (
    <div className={`overflow-auto ag-scroll rounded-xl ${card} ${extra}`}>
      <table className="w-full text-sm">
        <thead className={`border-b ${line}`}>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col" className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`divide-y ${divide}`}>{rows}</tbody>
      </table>
      {rows.length === 0 && (
        <p className={`p-8 text-center text-sm ${subText}`}>{emptyText}</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className={`flex gap-5 overflow-x-auto border-b ${line}`}>
        {tabs.map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSystemSubTab(id)}
            aria-pressed={systemSubTab === id}
            className={`h-10 shrink-0 border-b-2 text-sm ${systemSubTab === id ? "border-[#D4AF37] font-semibold" : `border-transparent ${subText}`}`}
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

      {systemSubTab === "users" &&
        table(
          ["Nama", "Role", "Grup"],
          db.users.map((u) => (
            <tr key={u.id} className={hover}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-sm font-semibold text-[#D4AF37]">
                    {(u.name || u.username || "?").charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <div className="whitespace-nowrap font-semibold">
                      {u.name}
                    </div>
                    <div className={`text-xs ${subText}`}>@{u.username}</div>
                  </div>
                </div>
              </td>
              <td className="whitespace-nowrap px-4 py-3 capitalize">
                {String(u.role || "-").replace("_", " ")}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {u.seller_group || "-"}
              </td>
            </tr>
          )),
          "Belum ada akun.",
        )}

      {systemSubTab === "roles" && (
        <div className={`divide-y rounded-xl ${card} ${divide}`}>
          {PERMISSIONS.map(([key, label, note]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold">{label}</div>
                <div className={`text-xs ${subText}`}>{note}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!!perms[key]}
                aria-label={label}
                disabled={!isSuperAdmin || !!permLoading[key]}
                onClick={() => togglePermission(key, !perms[key])}
                className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${perms[key] ? "bg-[#D4AF37]" : dark ? "bg-white/15" : "bg-zinc-300"}`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${perms[key] ? "translate-x-5" : ""} ${permLoading[key] ? "animate-pulse" : ""}`}
                />
              </button>
            </div>
          ))}
        </div>
      )}

      {systemSubTab === "audit" &&
        table(
          ["Waktu", "User", "Aksi", "Detail"],
          db.audit_logs.map((a) => (
            <tr key={a.id} className={`align-top ${hover}`}>
              <td
                className={`whitespace-nowrap px-4 py-3 text-xs tabular-nums ${subText}`}
              >
                {formatDateTime(a.at)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold">
                {a.user}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-xs ${line}`}
                >
                  {a.action}
                </span>
              </td>
              <td className="w-full min-w-[16rem] max-w-0 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setOpenLog(openLog === a.id ? null : a.id)}
                  aria-expanded={openLog === a.id}
                  title="Klik untuk lihat lengkap"
                  className={`block w-full text-left ${openLog === a.id ? "whitespace-pre-wrap break-words" : "truncate"}`}
                >
                  {a.detail}
                </button>
              </td>
            </tr>
          )),
          "Belum ada aktivitas.",
          "max-h-[65vh]",
        )}

      {systemSubTab === "backup" && isSuperAdmin && (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 ${card}`}
        >
          <div>
            <div className="text-sm font-semibold">Backup data</div>
            <div className={`text-xs ${subText}`}>
              Berisi data yang sedang dimuat di aplikasi, dalam format JSON.
            </div>
          </div>
          <button
            type="button"
            onClick={() => exportJson("AG_CELL_V9_1_BACKUP.json", db)}
            className="flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-sm font-semibold text-black"
          >
            <Download size={15} /> Download Backup
          </button>
        </div>
      )}
    </div>
  );
}
