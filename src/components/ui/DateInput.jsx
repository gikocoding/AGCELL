import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

// Format "YYYY-MM-DD" memakai waktu lokal (toISOString bisa mundur sehari di WIB)
const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const parse = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const fmt = (d, opts) => d.toLocaleDateString("id-ID", opts);

export default function DateInput({
  value,
  onChange,
  min,
  max,
  dark = true,
  placeholder = "Pilih tanggal",
  ariaLabel,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => new Date());
  const [pos, setPos] = useState({});
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const focusDay = useRef(false);

  const selected = parse(value);
  const todayKey = toKey(new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const offset = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  const isOff = (key) => Boolean((min && key < min) || (max && key > max));

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const openCalendar = () => {
    setCursor(selected || new Date());
    focusDay.current = true;
    setOpen(true);
  };

  // Selalu kirim bentuk event, jadi handler input lama tetap jalan
  const pick = (key) => {
    onChange({ target: { value: key } });
    close();
  };

  const shiftMonth = (n) => setCursor(new Date(year, month + n, 1));

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = buttonRef.current.getBoundingClientRect();
      const height = menuRef.current?.offsetHeight || 340;
      const fitsBelow = window.innerHeight - r.bottom > height + 14;
      const top = fitsBelow ? r.bottom + 6 : Math.max(8, r.top - height - 6);
      setPos({
        top,
        left: Math.max(8, Math.min(r.left, window.innerWidth - 288)),
      });
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    const onDown = (e) => {
      if (
        !buttonRef.current.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      )
        close(false);
    };

    place();
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !focusDay.current) return;
    focusDay.current = false;
    menuRef.current
      ?.querySelector(`[data-day="${toKey(cursor)}"]`)
      ?.focus({ preventScroll: true });
  }, [open, cursor, pos]);

  const onGridKey = (e) => {
    if (!STEPS[e.key]) return;
    e.preventDefault();
    focusDay.current = true;
    setCursor(new Date(year, month, cursor.getDate() + STEPS[e.key]));
  };

  // Tab berputar di dalam kalender
  const onMenuKey = (e) => {
    if (e.key !== "Tab") return;
    const items = [
      ...menuRef.current.querySelectorAll("button:not(:disabled)"),
    ];
    const edge = e.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement === edge) {
      e.preventDefault();
      items[e.shiftKey ? items.length - 1 : 0].focus();
    }
  };

  const nav =
    "flex h-7 w-7 items-center justify-center rounded-lg text-[#D4AF37] hover:bg-[#D4AF37]/15";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : openCalendar())}
        aria-label={
          ariaLabel &&
          `${ariaLabel}: ${selected ? fmt(selected, { dateStyle: "long" }) : placeholder}`
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition focus-visible:border-[#D4AF37] ${
          dark
            ? "bg-[#141416] text-white hover:border-[#D4AF37]"
            : "bg-white text-zinc-900 hover:border-[#B89328]"
        } ${open ? "border-[#D4AF37]" : dark ? "border-white/15" : "border-zinc-300"} ${className}`}
      >
        <CalendarDays size={14} className="shrink-0 text-[#D4AF37]" />
        <span className={`truncate ${selected ? "font-bold" : "opacity-60"}`}>
          {selected
            ? fmt(selected, { day: "2-digit", month: "short", year: "numeric" })
            : placeholder}
        </span>
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="dialog"
            aria-label={ariaLabel || placeholder}
            onKeyDown={onMenuKey}
            style={pos}
            className={`fixed z-[100] w-[280px] overflow-hidden rounded-2xl border ${
              dark
                ? "border-[#D4AF37]/40 bg-[#141416] text-zinc-100 shadow-2xl shadow-black/70"
                : "border-[#B89328]/40 bg-white text-zinc-900 shadow-xl"
            }`}
          >
            <div
              className={`flex items-center justify-between border-b p-2.5 ${
                dark
                  ? "border-white/10 bg-[#0B0B0D]"
                  : "border-zinc-200 bg-[#F8F7F4]"
              }`}
            >
              <button
                type="button"
                className={nav}
                onClick={() => shiftMonth(-1)}
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-bold" aria-live="polite">
                {fmt(cursor, { month: "long", year: "numeric" })}
              </span>
              <button
                type="button"
                className={nav}
                onClick={() => shiftMonth(1)}
                aria-label="Bulan berikutnya"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 p-2" onKeyDown={onGridKey}>
              {DAYS.map((d) => (
                <span
                  key={d}
                  className="py-1 text-center text-[10px] font-black uppercase text-[#D4AF37]"
                >
                  {d}
                </span>
              ))}
              {Array.from({ length: offset }, (_, i) => (
                <span key={`blank-${i}`} />
              ))}
              {Array.from({ length: total }, (_, i) => {
                const date = new Date(year, month, i + 1);
                const key = toKey(date);
                return (
                  <button
                    key={key}
                    type="button"
                    data-day={key}
                    disabled={isOff(key)}
                    onClick={() => pick(key)}
                    aria-label={fmt(date, { dateStyle: "long" })}
                    aria-pressed={key === value}
                    className={`h-8 rounded-lg text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] disabled:pointer-events-none disabled:opacity-25 ${
                      key === value
                        ? "bg-[#D4AF37] font-bold text-black"
                        : `${dark ? "hover:bg-white/10" : "hover:bg-zinc-100"} ${
                            key === todayKey
                              ? "border border-[#D4AF37]/70 font-bold"
                              : ""
                          }`
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            <div
              className={`flex justify-between border-t p-2 text-[10px] font-bold ${dark ? "border-white/10" : "border-zinc-200"}`}
            >
              <button
                type="button"
                onClick={() => pick("")}
                className="rounded px-2 py-1 opacity-70 hover:opacity-100"
              >
                Hapus
              </button>
              <button
                type="button"
                disabled={isOff(todayKey)}
                onClick={() => pick(todayKey)}
                className="rounded px-2 py-1 text-[#D4AF37] hover:bg-[#D4AF37]/15 disabled:opacity-30"
              >
                Hari ini
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
