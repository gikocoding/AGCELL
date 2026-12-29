import { useContext, useState } from "react";
import { REPORT_TYPES } from "../constants/index.js";
import { exportCsv } from "../lib/export.js";
import { formatDate, formatRp } from "../lib/format.js";
import { AppContext } from "../context/AppContext.jsx";
import { reportsAPI } from "../services/api.js";
import { getApiErrorMessage } from "../lib/backendAdapters.js";
import LoadingSpinner from "../components/ui/LoadingSpinner.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";

const SALE_BASE = [
  ["Invoice", "invoice"],
  ["Tanggal", "date", "date"],
  ["Model", "model"],
  ["Seller", "seller_name"],
];
const STOCK = [
  ["Model", "model"],
  ["Warna", "color"],
  ["Storage", "storage"],
  ["IMEI", "imei_1"],
  ["Status", "status"],
  ["Modal", "capital_cost", "rp"],
  ["Harga Minimum", "minimum_price", "rp"],
];
const SELLER = [
  ["Seller", "seller_name"],
  ["Unit Terjual", "total_sales"],
  ["Omzet", "total_revenue", "rp"],
  ["Margin Toko", "total_profit", "rp"],
  ["Rata-rata", "avg_transaction", "rp"],
];
const CASH = [
  ["Tanggal", "date", "date"],
  ["Tipe", "type"],
  ["Kategori", "category"],
  ["Rekening", "account_name"],
  ["Nominal", "amount", "rp"],
  ["Catatan", "note"],
];

const verified = (r) => r.status === "VERIFIED";

const REPORTS = {
  sales: {
    type: "sales_summary",
    filter: verified,
    columns: [
      ...SALE_BASE,
      ["Harga Jual", "actual_selling_price", "rp"],
      ["Setor", "official_setor", "rp"],
    ],
  },
  hpp: {
    type: "sales_summary",
    filter: verified,
    columns: [...SALE_BASE, ["HPP", "capital_cost", "rp"]],
  },
  margin: {
    type: "sales_summary",
    filter: verified,
    columns: [
      ...SALE_BASE,
      ["Setor", "official_setor", "rp"],
      ["HPP", "capital_cost", "rp"],
      ["Margin", "toko_margin", "rp"],
    ],
  },
  cancelled: {
    type: "sales_summary",
    filter: (r) => !verified(r),
    columns: [
      ...SALE_BASE,
      ["Harga Jual", "actual_selling_price", "rp"],
      ["Status", "status"],
    ],
  },
  stock: {
    type: "inventory_summary",
    filter: (r) => ["AVAILABLE", "PENDING", "RETURN"].includes(r.status),
    columns: STOCK,
  },
  returns: {
    type: "inventory_summary",
    filter: (r) => r.status === "RETURN",
    columns: STOCK,
  },
  purchases: {
    type: "purchase_summary",
    columns: [
      ["Kode", "code"],
      ["Tanggal", "date", "date"],
      ["Supplier", "supplier_name"],
      ["Unit", "unit_count"],
      ["Total", "total_cost", "rp"],
      ["Hutang", "payable", "rp"],
      ["Status", "status"],
    ],
  },
  seller: { type: "seller_performance", columns: SELLER },
  ranking: {
    type: "seller_performance",
    sort: (a, b) => Number(b.total_profit) - Number(a.total_profit),
    columns: [["Peringkat", "rank"], ...SELLER],
  },
  cashflow: { type: "cash_flow", columns: CASH },
  reserve: {
    type: "cash_flow",
    filter: (r, db) =>
      db.cash_accounts.some(
        (a) => a.type === "RESERVE" && a.name === r.account_name,
      ),
    columns: CASH,
  },
};

const display = (value, kind) => {
  if (kind === "rp") return formatRp(Number(value) || 0);
  if (kind === "date") return formatDate(value);
  return value ?? "-";
};

export default function ReportsPage() {
  const { dark, db, reportType, setReportType, canExport, card, inputCls } =
    useContext(AppContext);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [result, setResult] = useState(null); // { id, rows }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const report = REPORTS[reportType];
  const rows = result?.id === reportType ? result.rows : null;

  const generate = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        ...(startDate && { start_date: startDate }),
        ...(endDate && { end_date: endDate }),
      };
      let data = await reportsAPI.getReport(report.type, params);
      if (report.filter) data = data.filter((r) => report.filter(r, db));
      if (report.sort) data = [...data].sort(report.sort);
      setResult({
        id: reportType,
        rows: data.map((r, i) => ({ ...r, rank: i + 1 })),
      });
    } catch (err) {
      setResult(null);
      setError(getApiErrorMessage(err, "Gagal membuat laporan."));
    } finally {
      setLoading(false);
    }
  };

  const download = () =>
    exportCsv(
      `agcell_${reportType}.csv`,
      report.columns.map(([label]) => label),
      rows.map((r) =>
        report.columns.map(([, key, kind]) =>
          kind === "rp" ? Number(r[key]) || 0 : display(r[key], kind),
        ),
      ),
    );

  const field = `px-3 py-2 rounded-xl text-xs ${inputCls}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <select
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              setError("");
            }}
            className={`${field} font-bold`}
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Tanggal mulai"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={field}
          />
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={field}
          />
          <button
            onClick={generate}
            disabled={!report || loading}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold disabled:opacity-50"
          >
            Generate Report
          </button>
        </div>
        {canExport && rows?.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={download}
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              CSV
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold"
            >
              Print / PDF
            </button>
          </div>
        )}
      </div>

      <div className={`p-5 rounded-2xl ${card} text-xs`}>
        <div className="font-bold text-[#D4AF37] mb-2">
          {REPORT_TYPES.find((r) => r.id === reportType)?.label}
        </div>
        {!report ? (
          <EmptyState message="Laporan ini belum tersedia." />
        ) : loading ? (
          <LoadingSpinner label="Membuat laporan..." />
        ) : error ? (
          <ErrorState message={error} onRetry={generate} />
        ) : !rows ? (
          <EmptyState message="Pilih tipe report dan tanggal untuk generate." />
        ) : rows.length === 0 ? (
          <EmptyState message="Tidak ada data untuk periode ini." />
        ) : (
          <div className="overflow-x-auto ag-scroll">
            <table className="w-full text-left">
              <thead className={dark ? "bg-white/5" : "bg-zinc-100"}>
                <tr>
                  {report.columns.map(([label]) => (
                    <th key={label} className="p-2.5">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r, i) => (
                  <tr key={i}>
                    {report.columns.map(([label, key, kind]) => (
                      <td key={label} className="p-2.5">
                        {display(r[key], kind)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
