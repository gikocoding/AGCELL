import { useState } from 'react';
import { Loader2, Moon, Sun } from 'lucide-react';
import AgCellLogo from '../components/ui/AgCellLogo.jsx';
import CustomScrollbarStyles from '../components/ui/CustomScrollbarStyles.jsx';

export default function LoginPage({ dark, setDark, bgMain, card, subText, inputCls, handleLogin, loginUser, setLoginUser, loginPass, setLoginPass, loginErr }) {
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await handleLogin(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 relative ${bgMain}`}>
      <CustomScrollbarStyles dark={dark} />
      <button onClick={() => setDark(d => !d)} className={`absolute top-5 right-5 p-2.5 rounded-xl border ${card}`}>
        {dark ? <Sun size={18} className="text-[#F5D061]" /> : <Moon size={18} />}
      </button>
      <div className={`w-full max-w-md rounded-3xl p-8 ${card}`}>
        <div className="mb-6"><AgCellLogo stacked dark={dark} size={64} /></div>
        <form onSubmit={onSubmit} className="space-y-4">
          <input value={loginUser} onChange={e => setLoginUser(e.target.value)} placeholder="Username" className={`w-full px-4 py-3 rounded-xl text-sm outline-none ${inputCls}`} required />
          <input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} placeholder="Password" className={`w-full px-4 py-3 rounded-xl text-sm outline-none ${inputCls}`} required />
          {loginErr && <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">{loginErr}</div>}
          <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Masuk ke AG CELL.id
          </button>
        </form>
        <div className={`mt-5 pt-4 border-t ${dark ? 'border-white/10' : 'border-zinc-200'} text-[11px] ${subText} space-y-1 font-mono`}>
          <div>Super Admin: <strong>superadmin</strong> / <strong>Agcell2026!</strong></div>
          <div>Admin (RO): <strong>admin</strong> / <strong>Admin2026!</strong></div>
          <div>Seller: lihat 12 akun di System → Daftar User</div>
        </div>
      </div>
    </div>
  );
}
