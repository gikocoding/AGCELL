import { useEffect, useRef, useState } from "react";
import { X, AlertTriangle } from "lucide-react";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  variant = "default",
  input,
  initialValue = "",
  onConfirm,
  onCancel,
  dark,
}) {
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) setValue(initialValue);
  }, [open, initialValue]);

  useEffect(() => {
    if (open) {
      if (input && inputRef.current) {
        inputRef.current.focus();
      } else if (cancelRef.current) {
        cancelRef.current.focus();
      }
    }
  }, [open, input]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = dialog.querySelectorAll(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const card = dark
    ? "bg-[#131314] border border-white/[0.07]"
    : "bg-white border border-zinc-200";
  const subText = dark ? "text-zinc-400" : "text-zinc-500";
  const inputCls = dark
    ? "bg-white/[0.03] border border-white/10 text-white placeholder-zinc-500 focus:border-[#C9A646]"
    : "bg-white border border-zinc-300 text-zinc-900 focus:border-[#9A7B1F]";

  const confirmClass =
    variant === "danger"
      ? "bg-red-600 hover:bg-red-700 text-white"
      : "bg-[#D4AF37] hover:bg-[#E0BD4A] text-black";

  const confirmDisabled = input?.required && !value.trim();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className={`w-full max-w-md rounded-2xl p-6 ${card} space-y-4`}
      >
        <div className="flex items-start gap-3">
          {variant === "danger" && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15">
              <AlertTriangle size={20} className="text-red-500" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 id="confirm-title" className="text-lg font-bold">
              {title}
            </h3>
            <p id="confirm-message" className={`mt-2 text-sm whitespace-pre-line ${subText}`}>
              {message}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup"
            className="shrink-0 rounded-lg p-1 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        {input && (
          <div>
            {input.label && (
              <label
                htmlFor="confirm-input"
                className={`mb-1 block text-xs ${subText}`}
              >
                {input.label}
              </label>
            )}
            <input
              id="confirm-input"
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={input.placeholder || ""}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !confirmDisabled) {
                  e.preventDefault();
                  onConfirm(value);
                }
              }}
              className={`w-full rounded-xl px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-white/15 text-sm font-semibold hover:bg-white/5"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(input ? value : undefined)}
            disabled={confirmDisabled}
            className={`px-5 py-2 rounded-xl text-sm font-bold disabled:opacity-50 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
