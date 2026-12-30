import { useState } from "react";
import { Loader2, LogOut, X } from "lucide-react";
import AgCellLogo from "../ui/AgCellLogo.jsx";

const GROUPS = [
  ["Ringkasan", ["dashboard"]],
  ["Operasional", ["stock", "pos", "purchasing", "history"]],
  ["Bisnis", ["sellers", "finance", "reports"]],
  ["Pengaturan", ["master", "system"]],
];

export default function Sidebar({
  navItems,
  activeTab,
  setActiveTab,
  sidebarOpen,
  setSidebarOpen,
  dark,
  user,
  isSuperAdmin,
  isAdmin,
  handleLogout,
  collapsed,
}) {
  const hide = `whitespace-nowrap ${collapsed ? "lg:opacity-0" : ""}`;
  const [loggingOut, setLoggingOut] = useState(false);
  const onLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await handleLogout();
    } finally {
      setLoggingOut(false);
    }
  };
  const line = dark ? "border-white/[0.07]" : "border-zinc-200";
  const muted = dark ? "text-zinc-500" : "text-zinc-500";
  const idle = dark
    ? "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
    : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100";
  const on = dark
    ? "text-white bg-gradient-to-r from-[#D4AF37]/15 to-transparent"
    : "text-zinc-900 bg-gradient-to-r from-[#D4AF37]/20 to-transparent";
  const role = isSuperAdmin
    ? "Super Admin"
    : isAdmin
      ? "Admin (Read-Only)"
      : user.seller_group;

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div
        className={`hidden lg:block shrink-0 transition-all ${collapsed ? "w-[72px]" : "w-60"}`}
      />
      <aside
        className={`group fixed top-0 left-0 h-screen w-60 ${collapsed ? "lg:w-[72px]" : ""} overflow-hidden z-50 flex flex-col border-r transition-all ${line} ${
          dark ? "bg-[#0B0B0D]" : "bg-white"
        } ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="h-16 shrink-0 px-5 flex items-center justify-between">
          <div
            className={`overflow-hidden whitespace-nowrap ${collapsed ? "lg:w-8" : ""}`}
          >
            <AgCellLogo dark={dark} size={32} />
          </div>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2 [scrollbar-width:none]">
          {GROUPS.map(([title, ids]) => {
            const items = navItems.filter((n) => ids.includes(n.id));
            if (!items.length) return null;
            return (
              <div key={title} className="mb-4">
                <div className={`px-5 mb-1 text-xs ${hide} ${muted}`}>
                  {title}
                </div>
                {items.map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={label}
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        setActiveTab(id);
                        setSidebarOpen(false);
                      }}
                      className={`relative w-full h-10 px-7 lg:px-7 flex items-center gap-3 text-sm transition-colors ${active ? `font-semibold ${on}` : idle}`}
                    >
                      {active && (
                        <span className="absolute left-0 inset-y-2 w-[3px] rounded-r bg-[#D4AF37]" />
                      )}
                      <Icon
                        size={16}
                        strokeWidth={1.75}
                        className={`shrink-0 ${active ? "text-[#D4AF37]" : ""}`}
                      />
                      <span className={`${hide}`}>{label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className={`p-4 flex items-center gap-3 border-t ${line}`}>
          <div className="h-9 w-9 shrink-0 rounded-full bg-[#D4AF37] text-black flex items-center justify-center text-sm font-bold">
            {(user.name || "?").charAt(0).toUpperCase()}
          </div>
          <div className={`min-w-0 flex-1 ${hide}`}>
            <div className="text-sm font-semibold truncate">{user.name}</div>
            <div className={`text-xs truncate ${muted}`}>{role}</div>
          </div>
          <button
            type="button"
            aria-label="Keluar"
            title="Keluar"
            onClick={onLogout}
            disabled={loggingOut}
            className={`p-2 rounded-lg hover:text-red-400 disabled:opacity-50 ${hide} ${muted}`}
          >
            {loggingOut ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <LogOut size={16} />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
