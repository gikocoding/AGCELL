import { formatRp } from "../../lib/format";

export default function SellerTable({ list, dark, card, subText }) {
  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const track = dark ? "bg-white/[0.07]" : "bg-zinc-100";
  const th = `whitespace-nowrap px-4 py-3 text-xs font-medium ${subText}`;
  const num = "whitespace-nowrap px-4 py-3 text-right tabular-nums";
  const rows = [...list].sort(
    (a, b) => b.margin + b.spread - (a.margin + a.spread),
  );

  return (
    <div className={`overflow-x-auto ag-scroll rounded-xl ${card}`}>
      <table className="w-full text-sm">
        <thead className={`border-b ${line}`}>
          <tr>
            <th className={`${th} text-left`}>Seller</th>
            {["Unit", "Margin Toko", "Cuan Seller", "Kontribusi", "Target"].map(
              (h) => (
                <th key={h} className={`${th} text-right`}>
                  {h}
                </th>
              ),
            )}
            <th className={`${th} text-left`}>Capaian</th>
          </tr>
        </thead>
        <tbody className={`divide-y ${divide}`}>
          {rows.map((s) => (
            <tr key={s.id} className={hover}>
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-sm font-semibold text-[#D4AF37]">
                    {(s.name || "?").charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className={`text-xs ${subText}`}>{s.seller_group}</div>
                  </div>
                </div>
              </td>
              <td className={num}>{s.unitCount}</td>
              <td className={num}>{formatRp(s.margin)}</td>
              <td className={num}>{formatRp(s.spread)}</td>
              <td className={`${num} font-semibold`}>
                {formatRp(s.margin + s.spread)}
              </td>
              <td className={`${num} ${subText}`}>
                {formatRp(s.target_margin)}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-1.5 w-24 overflow-hidden rounded-full ${track}`}
                  >
                    <div
                      className="h-full rounded-full bg-[#D4AF37]"
                      style={{ width: `${Math.min(100, Math.max(0, s.pct))}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-semibold tabular-nums">
                    {s.target_margin > 0 ? `${s.pct}%` : "-"}
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className={`p-8 text-center text-sm ${subText}`}>
          Belum ada seller.
        </p>
      )}
    </div>
  );
}
