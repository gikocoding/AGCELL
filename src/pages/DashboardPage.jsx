import { useContext } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  XAxis,
  AreaChart,
  Area,
} from "recharts";
import { formatRp } from "../lib/format.js";
import { AppContext } from "../context/AppContext.jsx";

export default function DashboardPage() {
  const {
    dark,
    db,
    metrics,
    card,
    subText,
    setActiveTab,
    setStockSubTab,
    setStockStatusFilter,
    setStockCatFilter,
    setStockSeriesFilter,
    setStockModelFilter,
    setStockSimFilter,
    setStockSearch,
    setCoreViewTab,
  } = useContext(AppContext);
  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const focus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#D4AF37]";
  const tip = {
    background: dark ? "#141416" : "#fff",
    border: "1px solid #D4AF37",
    borderRadius: 8,
    fontSize: 12,
  };
  const itemStyle = { color: dark ? "#f4f4f5" : "#18181b" };

  const openStock = (status) => {
    setStockSearch("");
    setStockSeriesFilter("ALL");
    setStockModelFilter("");
    setStockCatFilter("ALL");
    setStockSimFilter("ALL");
    setCoreViewTab("all");
    setStockSubTab("list");
    setStockStatusFilter(status);
    setActiveTab("stock");
  };

  const shades = dark
    ? ["#D4AF37", "#A1A1AA", "#52525B"]
    : ["#B8952E", "#71717A", "#D4D4D8"];
  const actions = [
    [
      "Unit pending",
      metrics.pending,
      "bg-amber-400",
      () => openStock("PENDING"),
    ],
    ["Unit return", metrics.returned, "bg-red-400", () => openStock("RETURN")],
    [
      "Klaim garansi",
      metrics.garansi,
      "bg-zinc-400",
      () => openStock("GARANSI"),
    ],
    [
      "Sisa cicilan",
      formatRp(metrics.remInst),
      "bg-zinc-400",
      () => setActiveTab("finance"),
    ],
  ];
  const summary = [
    ["Omzet Setor", metrics.revenue],
    ["HPP Terjual", metrics.hpp],
    ["Margin Toko", metrics.margin],
  ];
  const assets = [
    { name: "Kas Operasional", value: metrics.opCash, fill: shades[0] },
    {
      name: "Modal Stok Aktif",
      value: metrics.activeStockModal,
      fill: shades[1],
    },
    { name: "Dana Cadangan", value: metrics.resCash, fill: shades[2] },
  ];
  const teams = [
    ["Core Team (4)", metrics.coreMargin, 16000000],
    ["Regular Seller (8)", metrics.regMargin, 14000000],
  ];
  const units = [
    ["Available", "AVAILABLE", metrics.available],
    ["Pending", "PENDING", metrics.pending],
    ["Sold", "SOLD", metrics.sold],
    ["Garansi", "GARANSI", metrics.garansi],
    ["Return", "RETURN", metrics.returned],
  ];

  // Sesuaikan nama field tanggal dengan respons API
  const daily = {};
  db.sales.forEach((sale) => {
    const raw = sale.verified_at || sale.created_at || sale.date;
    const time = new Date(raw || NaN);
    if (sale.status !== "VERIFIED" || Number.isNaN(time.getTime())) return;
    const key = time.toLocaleDateString("sv-SE");
    daily[key] = (daily[key] || 0) + (Number(sale.official_setor) || 0);
  });
  const trend = Object.keys(daily)
    .sort()
    .map((key) => ({
      day: new Date(`${key}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      }),
      omzet: daily[key],
    }));

  const box = `min-w-0 rounded-xl p-4 ${card}`;
  const title = "mb-3 text-sm font-semibold";
  const row = `flex h-10 w-full items-center gap-3 border-t text-sm ${line}`;
  const button = `${row} text-left ${hover} ${focus}`;
  const empty = dark ? "bg-white/10" : "bg-zinc-200";
  const kpis = [["Total Aset", metrics.totalEquity], ...summary];

  return (
    <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
      {kpis.map(([label, value]) => (
        <section key={label} className={box}>
          <h3 className={`text-xs ${subText}`}>{label}</h3>
          <p className="font-display mt-1 text-base sm:text-xl xl:text-2xl font-semibold tabular-nums break-words">
            {formatRp(value)}
          </p>
        </section>
      ))}

      <section className={`${box} col-span-2`}>
        <h3 className={title}>Margin vs Target</h3>
        <div className="space-y-4">
          {teams.map(([name, margin, target]) => {
            const percent = Math.round((margin / target) * 100);
            return (
              <div key={name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span>{name}</span>
                  <span className="font-display font-semibold tabular-nums">
                    {percent}%
                  </span>
                </div>
                <div className={`my-2 h-3 overflow-hidden rounded-sm ${empty}`}>
                  <div
                    className="h-full bg-[#D4AF37]"
                    style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
                  />
                </div>
                <p className={`text-xs tabular-nums ${subText}`}>
                  {formatRp(margin)} dari {formatRp(target)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className={`${box} col-span-2`}>
        <h3 className={title}>Komposisi Aset</h3>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="h-32 w-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assets}
                  dataKey="value"
                  innerRadius={44}
                  outerRadius={62}
                  stroke="none"
                >
                  {assets.map((a) => (
                    <Cell key={a.name} fill={a.fill} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatRp(v)}
                  contentStyle={tip}
                  itemStyle={itemStyle}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <dl className="w-full min-w-0">
            {assets.map((a) => (
              <div key={a.name} className={row}>
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: a.fill }}
                />
                <dt className={`truncate ${subText}`}>{a.name}</dt>
                <dd className="ml-auto whitespace-nowrap font-semibold tabular-nums">
                  {formatRp(a.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${box} col-span-2`}>
        <h3 className={title}>Perlu dicek</h3>
        {actions.map(([label, value, dot, onClick]) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className={button}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${value ? dot : empty}`}
            />
            <span>{label}</span>
            <span className="ml-auto font-semibold tabular-nums">{value}</span>
          </button>
        ))}
        <div className={row}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${empty}`} />
          <span>Cicilan dibayar</span>
          <span className="ml-auto font-semibold tabular-nums">
            {formatRp(metrics.paidInst)}
          </span>
        </div>
      </section>

      <section className={`${box} col-span-2`}>
        <h3 className={title}>Stok Unit ({metrics.totalUnits})</h3>
        {units.map(([label, status, value]) => (
          <button
            key={status}
            type="button"
            onClick={() => openStock(status)}
            className={button}
          >
            <span>{label}</span>
            <span className="ml-auto font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </section>

      {trend.length > 1 && (
        <section className={`${box} col-span-2 lg:col-span-4`}>
          <h3 className={title}>Omzet per hari</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trend}
                margin={{ top: 8, right: 12, bottom: 0, left: 12 }}
              >
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#8b8b93", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => formatRp(v)}
                  contentStyle={tip}
                  itemStyle={itemStyle}
                />
                <Area
                  type="monotone"
                  dataKey="omzet"
                  name="Omzet"
                  stroke="#D4AF37"
                  strokeWidth={2}
                  fill="#D4AF37"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
