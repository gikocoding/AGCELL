export default function StatusBadge({ status }) {
  const map = {
    AVAILABLE: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    PENDING: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    SOLD: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
    GARANSI: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    RETURN: 'bg-red-500/20 text-red-400 border-red-500/30',
    VERIFIED: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    RECEIVED: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    ACTIVE: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    ORDERED: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    PARTIAL: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    CANCELLED: 'bg-red-500/20 text-red-400 border-red-500/30',
    INACTIVE: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
    'Sudah dibayar': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    'Belum dibayar': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide ${map[status] || 'bg-white/10 text-zinc-300 border-white/10'}`}>{status}</span>;
}
