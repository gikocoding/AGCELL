export default function LoadingSpinner({ label = "Memuat data..." }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 py-20"
    >
      <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      <p className="text-xs opacity-60">{label}</p>
    </div>
  );
}
