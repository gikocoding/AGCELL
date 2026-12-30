import { useContext, useState, useMemo } from "react";
import { Loader2 } from "lucide-react";
import { REPORT_TYPES } from "../constants/index.js";
import { exportCsv } from "../lib/export.js";
import { formatDate, formatRp } from "../lib/format.js";
import { AppContext } from "../context/AppContext.jsx";
import { reportsAPI } from "../services/api.js";
import { getApiErrorMessage } from "../lib/backendAdapters.js";
import LoadingSpinner from "../components/ui/LoadingSpinner.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import BonusPanel from "../components/ui/BonusPanel.jsx";
import Select from "../components/ui/Select.jsx";
import DateInput from "../components/ui/DateInput.jsx";
import {
  loadAudit,
  loadCustomers,
  loadDistribution,
  loadInstallments,
  loadPnl,
  loadSuppliers,
} from "../lib/localReports.js";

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
const NO_TOTAL = ["minimum_price", "avg_transaction"];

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
  customer: {
    load: loadCustomers,
    columns: [
      ["Nama", "name"],
      ["Telepon", "phone"],
      ["Transaksi", "count"],
      ["Total Belanja", "total", "rp"],
    ],
  },
  supplier: {
    load: loadSuppliers,
    columns: [
      ["Nama", "name"],
      ["Jumlah PO", "count"],
      ["Total Pembelian", "total", "rp"],
      ["Sisa Hutang", "payable", "rp"],
    ],
  },
  installment: {
    load: loadInstallments,
    columns: [
      ["Bulan ke", "month"],
      ["Jatuh Tempo", "due_date", "date"],
      ["Nominal", "amount", "rp"],
      ["Status", "status"],
      ["Tanggal Bayar", "paid_at", "date"],
    ],
  },
  audit: {
    load: loadAudit,
    columns: [
      ["Waktu", "at", "date"],
      ["User", "user"],
      ["Role", "role"],
      ["Aksi", "action"],
      ["Detail", "detail"],
    ],
  },
  pnl: {
    load: loadPnl,
    columns: [
      ["Bulan", "month"],
      ["Margin Toko", "margin", "rp"],
      ["Cicilan", "installment", "rp"],
      ["Pengeluaran", "expense", "rp"],
      ["Laba Bersih", "net", "rp"],
    ],
  },
  distribution: {
    load: loadDistribution,
    columns: [
      ["Bulan", "month"],
      ["Laba Bersih", "net", "rp"],
      ["Founder", "founder", "rp"],
      ["Investor", "investor", "rp"],
      ["Core Team", "coreTeam", "rp"],
      ["Kas", "companyCash", "rp"],
      ["Defisit", "deficit", "rp"],
    ],
  },
};

const display = (value, kind) => {
  if (kind === "rp") return formatRp(Number(value) || 0);
  if (kind === "date") return formatDate(value);
  return value ?? "-";
};

export default function ReportsPage() {
  const {
    dark,
    db,
    reportType,
    setReportType,
    canExport,
    card,
    subText,
    inputCls,
  } = useContext(AppContext);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [result, setResult] = useState(null); // { id, rows }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const report = REPORTS[reportType];
  const rows = result?.id === reportType ? result.rows : null;
  const title = REPORT_TYPES.find((r) => r.id === reportType)?.label;
  const badRange = Boolean(startDate && endDate && startDate > endDate);

  const generate = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const params = {
        ...(startDate && { start_date: startDate }),
        ...(endDate && { end_date: endDate }),
      };
            let data = report.load
              ? await report.load({
                  db,
                  params,
                  start: startDate,
                  end: endDate,
                })
              : await reportsAPI.getReport(report.type, params);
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

  const changeDate = (setter) => (e) => {
    setter(e.target.value);
    setResult(null);
    setError("");
  };

  const line = dark ? "border-white/[0.08]" : "border-zinc-200";
  const divide = dark ? "divide-white/[0.08]" : "divide-zinc-200";
  const hover = dark ? "hover:bg-white/[0.04]" : "hover:bg-zinc-50";
  const field = `h-10 w-full min-w-0 rounded-lg px-3 text-sm outline-none ${inputCls}`;
  const label = `mb-1 block text-xs ${subText}`;
  const reportOptions = useMemo(
    () => REPORT_TYPES.map((r) => ({ value: r.id, label: r.label })),
    []
  );
  const button = `h-10 rounded-lg border px-4 text-sm font-semibold ${line} ${hover}`;
  const align = (kind) =>
    kind === "rp" ? "text-right tabular-nums" : "text-left";
  const total = (key, kind) =>
    kind === "rp" && !NO_TOTAL.includes(key)
      ? rows.reduce((s, r) => s + (Number(r[key]) || 0), 0)
      : null;

  
    if (reportType === "bonus") {
      return (
        <div className="space-y-4">
          <Select
            value={reportType}
            onChange={setReportType}
            options={reportOptions}
            dark={dark}
            ariaLabel="Jenis laporan"
            className="rounded-lg"
          />
          <BonusPanel />
        </div>
      );
    }

  return (
    <div className="space-y-4">
      <style>{`
        @media print {
          @page { size: landscape; margin: 10mm; }
          body * { visibility: hidden; }
          #report, #report * { visibility: visible; color: #000 !important; background: transparent !important; }
          #report { position: absolute; left: 0; top: 0; width: 100%; border: 0; box-shadow: none; }
          #report .report-scroll { overflow: visible; max-height: none; }
        }
      `}</style>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <label
          className="col-span-2 min-w-0 lg:col-span-1"
          htmlFor="report-type-select"
        >
          <span className={label}>Jenis laporan</span>
          <Select
            id="report-type-select"
            value={reportType}
            onChange={(val) => {
              setReportType(val);
              setError("");
            }}
            options={reportOptions}
            dark={dark}
            className="rounded-lg"
          />
        </label>
        <div className="min-w-0">
          <span className={label}>Dari tanggal</span>
          <DateInput
            value={startDate}
            onChange={changeDate(setStartDate)}
            max={endDate}
            dark={dark}
            ariaLabel="Dari tanggal"
          />
        </div>
        <div className="min-w-0">
          <span className={label}>Sampai tanggal</span>
          <DateInput
            value={endDate}
            onChange={changeDate(setEndDate)}
            min={startDate}
            dark={dark}
            ariaLabel="Sampai tanggal"
          />
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={!report || loading || badRange}
          className="col-span-2 h-10 rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-black disabled:opacity-50 lg:col-span-1 inline-flex items-center justify-center gap-2"
        >
          {loading && <Loader2 size={15} className="animate-spin" />}
          Buat Laporan
        </button>
      </div>
      {badRange && (
        <p role="alert" className="text-sm text-red-400">
          Tanggal mulai melewati tanggal akhir.
        </p>
      )}

      <div id="report" className={`overflow-hidden rounded-xl ${card}`}>
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b p-4 ${line}`}
        >
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className={`text-xs ${subText}`}>
              {startDate ? formatDate(startDate) : "Awal"} sampai{" "}
              {endDate ? formatDate(endDate) : "sekarang"}
              {rows ? `, ${rows.length} baris` : ""}
            </p>
          </div>
          {canExport && rows?.length > 0 && (
            <div className="flex gap-2 print:hidden">
              <button type="button" onClick={download} className={button}>
                CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className={button}
              >
                Cetak / PDF
              </button>
            </div>
          )}
        </div>
        {!report ? (
          <EmptyState message="Laporan ini belum tersedia." />
        ) : loading ? (
          <LoadingSpinner label="Membuat laporan..." />
        ) : error ? (
          <ErrorState message={error} onRetry={generate} />
        ) : !rows ? (
          <EmptyState message="Pilih jenis laporan dan tanggal, lalu klik Buat Laporan." />
        ) : rows.length === 0 ? (
          <EmptyState message="Tidak ada data untuk periode ini." />
        ) : (
          <div className="report-scroll max-h-[65vh] overflow-auto ag-scroll">
            <table className="w-full text-sm">
              <thead className={`border-b ${line}`}>
                <tr>
                  {report.columns.map(([name, , kind]) => (
                    <th
                      key={name}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-3 text-xs font-medium ${subText} ${align(kind)}`}
                    >
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${divide}`}>
                {rows.map((r, i) => (
                  <tr key={i} className={hover}>
                    {report.columns.map(([name, key, kind]) => (
                      <td
                        key={name}
                        title={key === "note" ? r[key] || "" : undefined}
                        className={`whitespace-nowrap px-4 py-3 ${align(kind)} ${key === "note" ? "max-w-[18rem] truncate print:whitespace-normal" : ""}`}
                      >
                        {display(r[key], kind)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {report.columns.some(
                ([, key, kind]) => kind === "rp" && !NO_TOTAL.includes(key),
              ) &&
                reportType !== "cashflow" &&
                reportType !== "reserve" && (
                  <tfoot className={`border-t-2 ${line}`}>
                    <tr className="font-semibold">
                      {report.columns.map(([name, key, kind], i) => (
                        <td
                          key={name}
                          className={`whitespace-nowrap px-4 py-3 ${align(kind)}`}
                        >
                          {i === 0
                            ? "Total"
                            : total(key, kind) === null
                              ? ""
                              : formatRp(total(key, kind))}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
