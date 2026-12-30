import { reportsAPI } from "../services/api.js";
import { calculateProfitSplit } from "./profitSplit.js";

const AUTO_CATEGORIES = ["Pembayaran Pembelian", "Pembatalan Penjualan"];

const day = (v) => (v ? new Date(v).toLocaleDateString("en-CA") : "");
const inRange = (v, start, end) =>
  (!start || day(v) >= start) && (!end || day(v) <= end);
const sum = (list, key) => list.reduce((s, x) => s + (Number(x[key]) || 0), 0);

async function monthly({ db, params, start, end }) {
  const [sales, cash] = await Promise.all([
    reportsAPI.getReport("sales_summary", params),
    reportsAPI.getReport("cash_flow", params),
  ]);
  const now = new Date();
  const installmentEnd =
    end || day(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const months = {};
  const add = (date, key, value) => {
    const month = day(date).slice(0, 7);
    months[month] ??= { month, margin: 0, installment: 0, expense: 0 };
    months[month][key] += Number(value) || 0;
  };

  sales
    .filter((s) => s.status === "VERIFIED")
    .forEach((s) => add(s.date, "margin", s.toko_margin));
  cash
    .filter(
      (t) =>
        t.type === "OUT" &&
        !AUTO_CATEGORIES.includes(t.category) &&
        !/cicilan|bagi hasil/i.test(t.category || ""),
    )
    .forEach((t) => add(t.date, "expense", t.amount));
  db.installments
    .filter((i) => inRange(i.due_date, start, installmentEnd))
    .forEach((i) => add(i.due_date, "installment", i.amount));

  return Object.values(months)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({ ...m, net: m.margin - m.installment - m.expense }));
}

export const loadPnl = monthly;

export async function loadDistribution(ctx) {
  const rows = await monthly(ctx);
  const { profitSplit, coreTeamSplitEnabled } = ctx.db.settings;
  return rows.map((m) => {
    const split = calculateProfitSplit(
      m.margin - m.expense,
      m.installment,
      profitSplit,
      coreTeamSplitEnabled,
    );
    return { ...m, ...split, month: m.month, installment: m.installment };
  });
}

export const loadInstallments = ({ db, start, end }) =>
  db.installments.filter((i) => inRange(i.due_date, start, end));

export const loadAudit = ({ db, start, end }) =>
  db.audit_logs.filter((a) => inRange(a.at, start, end));

export const loadCustomers = ({ db, start, end }) => {
  const sales = db.sales.filter(
    (s) => s.status === "VERIFIED" && inRange(s.created_at, start, end),
  );
  return db.customers.map((c) => {
    const mine = sales.filter((s) => s.customer_id === c.id);
    return {
      name: c.name,
      phone: c.phone || "-",
      count: mine.length,
      total: sum(mine, "actual_selling_price"),
    };
  });
};

export const loadSuppliers = ({ db, start, end }) => {
  const purchases = db.purchases.filter(
    (p) => p.status !== "CANCELLED" && inRange(p.date, start, end),
  );
  return db.suppliers.map((s) => {
    const mine = purchases.filter((p) => p.supplier_id === s.id);
    return {
      name: s.name,
      count: mine.length,
      total: sum(mine, "total_cost"),
      payable: sum(mine, "payable"),
    };
  });
};
