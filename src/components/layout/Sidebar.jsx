import { LogOut, X } from 'lucide-react';
import AgCellLogo from '../ui/AgCellLogo.jsx';

export default function Sidebar({ navItems, activeTab, setActiveTab, sidebarOpen, setSidebarOpen, dark, user, isSuperAdmin, isAdmin, handleLogout }) {
  return (
    <>
      {sidebarOpen && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 z-50 flex flex-col border-r transition-transform ${
        dark ? 'bg-[#08080A] border-white/10' : 'bg-white border-zinc-200'
      } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className={`p-4 flex items-center justify-between border-b ${dark ? 'border-white/10' : 'border-zinc-200'}`}>
          <AgCellLogo dark={dark} size={36} />
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden"><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto ag-scroll p-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button key={item.id} onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black font-bold' : dark ? 'text-zinc-300 hover:bg-white/5' : 'text-zinc-700 hover:bg-zinc-100'
                }`}>
                <Icon size={17} /> <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className={`p-4 border-t ${dark ? 'border-white/10' : 'border-zinc-200'}`}>
          <div className="font-bold text-sm truncate">{user.name}</div>
          <div className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-bold mb-2.5">
            {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Admin (Read-Only)' : user.seller_group}
          </div>
          <button onClick={handleLogout} className={`w-full py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 hover:bg-red-500/15 hover:text-red-400 ${dark ? 'border-white/15' : 'border-zinc-300'}`}>
            <LogOut size={14} /> Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
