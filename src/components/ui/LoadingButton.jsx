import { Loader2 } from "lucide-react";

export default function LoadingButton({
  loading = false,
  disabled = false,
  icon: Icon,
  children,
  className = "",
  type = "button",
  onClick,
  ...props
}) {
  const isDisabled = loading || disabled;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={{ minWidth: loading ? "auto" : undefined }}
      {...props}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : Icon ? (
        <Icon size={16} />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
