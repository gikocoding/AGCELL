export default function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 py-20 text-center"
    >
      <p className="text-sm text-red-500">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D4AF37] text-black"
      >
        Coba lagi
      </button>
    </div>
  );
}
