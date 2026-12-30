import { useState } from "react";
import { Loader2 } from "lucide-react";

export default function ErrorState({ message, onRetry }) {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 py-20 text-center"
    >
      <p className="text-sm text-red-500">{message}</p>
      <button
        type="button"
        onClick={handleRetry}
        disabled={retrying}
        className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D4AF37] text-black disabled:opacity-50 inline-flex items-center gap-2"
      >
        {retrying && <Loader2 size={14} className="animate-spin" />}
        Coba lagi
      </button>
    </div>
  );
}
