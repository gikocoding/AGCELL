import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";

export default function Topbar({
  activeTab,
  isRegularSeller,
  isCoreTeam,
  navItems,
  dark,
  setDark,
  setSidebarOpen,
  collapsed,
  setCollapsed,
}) {
  const title =
    activeTab === "stock" && isRegularSeller
      ? "Katalog Resmi AG CELL"
      : activeTab === "stock" && isCoreTeam
        ? "Katalog Lengkap Core Team"
        : navItems.find((n) => n.id === activeTab)?.label;
  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const btn = `p-2.5 rounded-full border ${dark ? "border-white/10 hover:bg-white/5" : "border-zinc-200 hover:bg-zinc-100"}`;

  return (
    <header
      className={`sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 border-b backdrop-blur-md ${dark ? "bg-[#0B0B0D]/85 border-white/[0.07]" : "bg-white/85 border-zinc-200"}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Buka menu"
          onClick={() => setSidebarOpen(true)}
          className={`lg:hidden ${btn}`}
        >
          <Menu size={16} />
        </button>
        <button
          type="button"
          aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((c) => !c)}
          className={`hidden lg:block ${btn}`}
        >
          {collapsed ? (
            <PanelLeftOpen size={16} />
          ) : (
            <PanelLeftClose size={16} />
          )}
        </button>
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-semibold tracking-tight truncate">
            {title}
          </h2>
          <p className="text-xs text-zinc-500 truncate">{today}</p>
        </div>
      </div>
      <button
        type="button"
        aria-label={dark ? "Mode terang" : "Mode gelap"}
        onClick={() => setDark((d) => !d)}
        className={btn}
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  );
}
