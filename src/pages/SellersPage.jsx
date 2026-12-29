import { useContext } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatRp, formatRpCompact } from "../lib/format.js";
import { AppContext } from "../context/AppContext.jsx";

export default function SellersPage() {
  const { dark, sellerSubTab, setSellerSubTab, sellerStats, card, subText } =
    useContext(AppContext);
  const regular = sellerStats.filter(
    (s) => s.seller_group === "Regular Seller",
  );
  const core = sellerStats.filter((s) => s.seller_group === "Core Team");
  const list =
    sellerSubTab === "regular"
      ? regular
      : sellerSubTab === "core"
        ? core
        : sellerStats;

  const sumTeam = (arr) => {
    const margin = arr.reduce((s, x) => s + x.margin, 0);
    const spread = arr.reduce((s, x) => s + x.spread, 0);
    const target = arr.reduce((s, x) => s + (x.target_margin || 0), 0);
    return {
      sellers: arr.length,
      units: arr.reduce((s, x) => s + x.unitCount, 0),
      margin,
      spread,
      target,
      total: margin + spread,
      pct: target > 0 ? Math.round((margin / target) * 100) : 0,
    };
  };

  const tabs = [
    ["regular", "Regular Seller", regular],
    ["core", "Core Team", core],
    ["consolidated", "Semua Tim", sellerStats],
  ];
  const ranking = list
    .map((s) => ({
      id: s.id,
      name: s.name,
      value: Math.max(0, s.margin + s.spread),
    }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const totalContribution = ranking.reduce((s, x) => s + x.value, 0);

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const track = dark ? "bg-white/[0.07]" : "bg-zinc-100";
  const gold = dark ? "#D4AF37" : "#B8952E";
  const panel = `min-w-0 rounded-xl ${card}`;
  const axis = dark ? "#a1a1aa" : "#52525b";

  const progress = (pct) => (
    <div className={`h-1.5 overflow-hidden rounded-full ${track}`}>
      <div
        className="h-full rounded-full"
        style={{
          width: `${Math.min(100, Math.max(0, pct))}%`,
          background: gold,
        }}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <div
        className={`${panel} grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0 ${divide}`}
      >
        {tabs.map(([id, name, arr]) => {
          const t = sumTeam(arr);
          return (
            <section key={id} className="min-w-0 p-5">
              <h4 className="text-sm font-semibold">{name}</h4>
              <p className={`text-xs ${subText}`}>
                {t.sellers} seller, {t.units} unit
              </p>
              <p className="mt-4 text-2xl font-semibold tabular-nums">
                {formatRp(t.total)}
              </p>
              <p className={`text-xs ${subText}`}>Total kontribusi</p>
              <dl className="mt-4 space-y-1 text-sm tabular-nums">
                {[
                  ["Margin Toko", t.margin],
                  ["Cuan Seller", t.spread],
                  ["Target Margin", t.target],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className={subText}>{k}</dt>
                    <dd className="font-medium">{formatRp(v)}</dd>
                  </div>
                ))}
              </dl>
              <div className="mb-1.5 mt-4 flex justify-between text-sm">
                <span className={subText}>Capaian target</span>
                <span className="font-semibold tabular-nums">
                  {t.target > 0 ? `${t.pct}%` : "-"}
                </span>
              </div>
              {progress(t.pct)}
            </section>
          );
        })}
      </div>

      <div
        className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border p-1 ${line}`}
      >
        {tabs.map(([id, name, arr]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSellerSubTab(id)}
            aria-pressed={sellerSubTab === id}
            className={`h-8 shrink-0 rounded-md px-3 text-sm font-medium ${sellerSubTab === id ? "bg-[#D4AF37] text-black" : subText}`}
          >
            {name} ({arr.length})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className={`${panel} p-5 xl:col-span-2`}>
          <h4 className="mb-4 text-sm font-semibold">
            Margin dan cuan per seller
          </h4>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={list} barGap={2}>
                <CartesianGrid
                  vertical={false}
                  stroke={dark ? "rgba(255,255,255,0.07)" : "#e4e4e7"}
                />
                <XAxis
                  dataKey="name"
                  stroke={axis}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={formatRpCompact}
                  stroke={axis}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={false}
                  formatter={(v) => formatRp(v)}
                  contentStyle={{
                    backgroundColor: dark ? "#141416" : "#fff",
                    borderColor: gold,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="margin"
                  name="Margin Toko"
                  fill={gold}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="spread"
                  name="Cuan Seller"
                  fill={dark ? "#a1a1aa" : "#71717a"}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="target_margin"
                  name="Target"
                  fill={dark ? "#3f3f46" : "#d4d4d8"}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={`${panel} p-5`}>
          <h4 className="text-sm font-semibold">Kontribusi per seller</h4>
          <p className={`text-xs ${subText}`}>
            Total {formatRp(totalContribution)}
          </p>
          <div className="ag-scroll mt-4 max-h-72 space-y-4 overflow-y-auto pr-1">
            {ranking.length === 0 && (
              <p className={`text-sm ${subText}`}>Belum ada data penjualan.</p>
            )}
            {ranking.map((s) => {
              const pct = Math.round((s.value / totalContribution) * 100);
              return (
                <div key={s.id}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="truncate">{s.name}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatRpCompact(s.value)}{" "}
                      <span className={subText}>{pct}%</span>
                    </span>
                  </div>
                  {progress(pct)}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className={`rounded-2xl overflow-hidden ${card}`}>
        <div className="overflow-x-auto ag-scroll">
          <table className="w-full text-xs text-left">
            <thead
              className={dark ? "bg-white/5 text-zinc-400" : "bg-zinc-100"}
            >
              <tr>
                <th className="p-3">Seller</th>
                <th className="p-3">Grup</th>
                <th className="p-3">Unit Terjual</th>
                <th className="p-3">Margin Toko</th>
                <th className="p-3">Cuan Seller</th>
                <th className="p-3">Total Kontribusi</th>
                <th className="p-3">Target Margin</th>
                <th className="p-3">Capaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {list.map((s) => (
                <tr key={s.id}>
                  <td className="p-3 font-bold">{s.name}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.seller_group === "Core Team" ? "bg-[#CFA856]/20 text-[#F5D061]" : "bg-emerald-500/20 text-emerald-400"}`}
                    >
                      {s.seller_group}
                    </span>
                  </td>
                  <td className="p-3">{s.unitCount}</td>
                  <td className="p-3 font-semibold text-[#D4AF37]">
                    {formatRp(s.margin)}
                  </td>
                  <td className="p-3 font-semibold text-emerald-400">
                    {formatRp(s.spread)}
                  </td>
                  <td className="p-3 font-semibold text-sky-400">
                    {formatRp(s.margin + s.spread)}
                  </td>
                  <td className="p-3">{formatRp(s.target_margin)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-16 h-1.5 rounded-full overflow-hidden ${dark ? "bg-white/10" : "bg-zinc-200"}`}
                      >
                        <div
                          className="h-full bg-gradient-to-r from-[#CFA856] to-[#F5D061]"
                          style={{
                            width: `${Math.min(100, Math.max(0, s.pct))}%`,
                          }}
                        />
                      </div>
                      <span className="font-bold">
                        {s.target_margin > 0 ? `${s.pct}%` : "-"}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
