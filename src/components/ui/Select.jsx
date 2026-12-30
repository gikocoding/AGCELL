import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";

const THEMES = {
  dark: {
    trigger: "bg-[#141416] text-white",
    border: "border-white/15 hover:border-[#D4AF37]",
    muted: "opacity-60",
    menu: "bg-[#141416] border-[#D4AF37]/40 text-zinc-100 shadow-2xl shadow-black/70",
    header: "border-white/10 bg-[#0B0B0D]",
    input: "bg-black/60 border-white/15 text-white",
    hover: "hover:bg-white/5",
    active: "bg-white/10",
  },
  light: {
    trigger: "bg-white text-zinc-900",
    border: "border-zinc-300 hover:border-[#B89328]",
    muted: "opacity-60",
    menu: "bg-white border-[#B89328]/40 text-zinc-900 shadow-xl",
    header: "border-zinc-200 bg-[#F8F7F4]",
    input: "bg-white border-zinc-300",
    hover: "hover:bg-zinc-50",
    active: "bg-zinc-100",
  },
};

export default function Select({
  value,
  onChange,
  options = [],
  dark = true,
  disabled = false,
  error = false,
  placeholder = "Pilih...",
  searchable,
  ariaLabel,
  id,
  className = "",
  icon: Icon,
  emptyMessage = "Tidak ada pilihan",
}) {
  const autoSearchable = searchable ?? options.length > 10;
  const theme = dark ? THEMES.dark : THEMES.light;
  const uid = useId();
  const baseId = id || uid;
  const listId = `${baseId}-list`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState({});
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!autoSearchable || !q) return options;
    return options.filter((opt) =>
      String(opt.label ?? "")
        .toLowerCase()
        .includes(q),
    );
  }, [options, query, autoSearchable]);

  const selectedOption = options.find((opt) => opt.value === value);

  const openMenu = () => {
    setQuery("");
    setFocusedIndex(options.findIndex((opt) => opt.value === value));
    setOpen(true);
  };

  const closeMenu = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const updatePosition = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 14;
    const above = rect.top - 14;
    const openUp = below < 300 && above > below;
    const width = Math.min(
      Math.max(rect.width, autoSearchable ? 280 : 200),
      window.innerWidth - 16,
    );
    setMenuStyle({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      width,
      maxHeight: Math.min(320, openUp ? above : below),
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const rafId = requestAnimationFrame(() => searchRef.current?.focus());

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeMenu();
      }
    };
    const onMouseDown = (e) => {
      if (
        !wrapRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) {
        closeMenu(false);
      }
    };

    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (open && focusedIndex >= 0) {
      document
        .getElementById(`${baseId}-option-${focusedIndex}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [open, focusedIndex, baseId]);

  const handleSelect = (optValue) => {
    onChange(optValue);
    closeMenu();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    const typing = e.target === searchRef.current;

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openMenu();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setFocusedIndex((i) =>
        Math.max(0, Math.min(filteredOptions.length - 1, i + step)),
      );
    } else if (e.key === "Enter" || (e.key === " " && !typing)) {
      e.preventDefault();
      if (!open) openMenu();
      else if (filteredOptions[focusedIndex])
        handleSelect(filteredOptions[focusedIndex].value);
      else closeMenu();
    } else if (e.key === "Tab" && open) {
      // Fokus kembali ke tombol dulu, supaya Tab lanjut ke field berikutnya
      closeMenu(typing);
    }
  };

  const activeId =
    open && filteredOptions[focusedIndex]
      ? `${baseId}-option-${focusedIndex}`
      : undefined;
  const radius = className.includes("rounded") ? "" : "rounded-xl";
  const stateBorder = error
    ? "border-red-400 ring-4 ring-red-500/15"
    : open
      ? "border-[#D4AF37]"
      : `${theme.border} focus-visible:border-[#D4AF37]`;

  const menu = open && !disabled && (
    <div
      ref={menuRef}
      style={menuStyle}
      className={`fixed z-[100] flex flex-col overflow-hidden rounded-2xl border ${theme.menu}`}
    >
      {autoSearchable && (
        <div className={`shrink-0 border-b p-2.5 ${theme.header}`}>
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D4AF37]"
            />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setFocusedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Cari..."
              aria-label="Cari pilihan"
              aria-controls={listId}
              aria-activedescendant={activeId}
              className={`w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#D4AF37] ${theme.input}`}
            />
          </div>
        </div>
      )}

      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={ariaLabel}
        className="ag-scroll min-h-0 flex-1 max-h-64 space-y-1 overflow-y-auto p-2"
      >
        {filteredOptions.length === 0 ? (
          <div className={`px-3 py-4 text-center text-xs ${theme.muted}`}>
            {emptyMessage}
          </div>
        ) : (
          filteredOptions.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === focusedIndex;
            return (
              <Fragment key={String(opt.value)}>
                {opt.group && opt.group !== filteredOptions[idx - 1]?.group && (
                  <div
                    role="presentation"
                    className="px-2 pb-0.5 pt-1.5 text-[10px] font-black uppercase text-[#D4AF37]"
                  >
                    {opt.group}
                  </div>
                )}
                <button
                  id={`${baseId}-option-${idx}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setFocusedIndex(idx)}
                  onClick={() => handleSelect(opt.value)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-left text-xs ${
                    isSelected
                      ? "bg-[#D4AF37] font-bold text-black"
                      : isActive
                        ? theme.active
                        : theme.hover
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.count !== undefined && (
                    <span className="shrink-0 font-mono text-[10px] opacity-75">
                      {opt.count}
                    </span>
                  )}
                </button>
              </Fragment>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        ref={buttonRef}
        type="button"
        id={id}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-activedescendant={autoSearchable ? undefined : activeId}
        aria-invalid={error || undefined}
        className={`flex w-full items-center justify-between gap-2 border px-3 py-2 text-xs font-semibold outline-none transition disabled:pointer-events-none disabled:opacity-45 ${radius} ${theme.trigger} ${stateBorder} ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && <Icon size={14} className="shrink-0 text-[#D4AF37]" />}
          <span
            className={`truncate ${selectedOption ? "font-bold" : theme.muted}`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.count !== undefined && (
            <span className="shrink-0 rounded-full bg-[#D4AF37]/20 px-1.5 py-0.5 font-mono text-[10px] text-[#D4AF37]">
              {selectedOption.count}
            </span>
          )}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform motion-reduce:transition-none ${
            open ? "rotate-180 text-[#D4AF37]" : "opacity-60"
          }`}
        />
      </button>
      {menu && createPortal(menu, document.body)}
    </div>
  );
}
