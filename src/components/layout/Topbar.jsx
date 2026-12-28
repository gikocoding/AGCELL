import { Menu, Moon, Sun } from 'lucide-react';

export default function Topbar({ activeTab, isRegularSeller, isCoreTeam, navItems, dark, setDark, setSidebarOpen }) {
  return (
    <header className={`sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between border-b backdrop-blur-md ${dark ? 'bg-[#0B0B0D]/85 border-white/10' : 'bg-white/85 border-zinc-200'}`}>
      <div className="flex items-center gap-3">
        <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl border border-white/10"><Menu size={18} /></button>
        <h2 className="text-base sm:text-lg font-bold truncate">
          {activeTab === 'stock' && isRegularSeller ? 'Katalog Resmi AG CELL'
            : activeTab === 'stock' && isCoreTeam ? 'Katalog Lengkap Core Team'
              : navItems.find(n => n.id === activeTab)?.label}
        </h2>
      </div>
      <button onClick={() => setDark(d => !d)} className={`p-2 rounded-xl border ${dark ? 'border-white/10' : 'border-zinc-300'}`}>
        {dark ? <Sun size={18} className="text-[#F5D061]" /> : <Moon size={18} />}
      </button>
    </header>
  );
}
