export default function AgCellLogo({ stacked = false, dark = true, size = 40 }) {
  return (
    <div
      className={`flex ${stacked ? "flex-col items-center text-center gap-2" : "items-center gap-3"}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="agGold91"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F5D061" />
            <stop offset="50%" stopColor="#CFA856" />
            <stop offset="100%" stopColor="#9A7618" />
          </linearGradient>
        </defs>
        <path
          d="M14 14 A26 26 0 0 1 50 14"
          stroke="url(#agGold91)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M54 20 A26 26 0 0 1 54 44"
          stroke="url(#agGold91)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M50 50 A26 26 0 0 1 14 50"
          stroke="url(#agGold91)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M10 44 A26 26 0 0 1 10 20"
          stroke="url(#agGold91)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M17 42 L25 22 L33 42"
          stroke="url(#agGold91)"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 35 H30"
          stroke="url(#agGold91)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M47 26 A9 10 0 1 0 47 39 V33 H41"
          stroke="url(#agGold91)"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className={stacked ? "" : "leading-none"}>
        <div
          className={`font-black tracking-tight ${stacked ? "text-2xl" : "text-lg"} ${dark ? "text-white" : "text-neutral-900"}`}
        >
          AG CELL
          <span className="text-xs font-bold">.id</span>
        </div>
        <div
          className={`text-[8px] uppercase tracking-[0.22em] mt-1 font-bold ${dark ? "text-[#CFA856]" : "text-[#8A6D1B]"}`}
        >
          DEFINED BY QUALITY.
        </div>
      </div>
    </div>
  );
}
