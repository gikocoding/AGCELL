import { DEFAULT_PERMISSIONS, DB_KEY } from "../constants/index.js";
import { addDaysIso } from "../lib/format.js";
import {
  DEFAULT_PROFIT_SPLIT,
  normalizeProfitSplit,
} from "../lib/profitSplit.js";

// Sementara: hanya data yang belum punya endpoint backend yang disimpan lokal
const LOCAL_KEY = "agcell_local_v1";

const DEFAULT_SETTINGS = {
  storeName: "AG CELL.id",
  tagline: "DEFINED BY QUALITY.",
  storeAddress: "Surabaya, Jawa Timur, Indonesia",
  storePhone: "0812-3456-7890",
  unitWarrantyDays: 30,
  monthlyInstallment: 5700000,
  coreTeamSplitEnabled: false,
  profitSplit: DEFAULT_PROFIT_SPLIT,
  reserveSafeThreshold: 17100000,
};

const defaultInstallments = () =>
  Array.from({ length: 24 }, (_, i) => ({
    month: i + 1,
    due_date: addDaysIso("2027-01-05T00:00:00.000Z", i * 30),
    amount: 5700000,
    status: "Belum dibayar",
    paid_at: null,
  }));

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export function saveLocal({ settings, permissions, installments, audit_logs }) {
  try {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify({ settings, permissions, installments, audit_logs }),
    );
  } catch {}
}

export function buildInitialDatabase() {
  const saved = read(LOCAL_KEY) || read(DB_KEY) || {}; // DB_KEY: pindahkan data lama sekali saja
  const settings = { ...DEFAULT_SETTINGS, ...saved.settings };
  settings.profitSplit = normalizeProfitSplit(settings.profitSplit);

  return {
    settings,
    permissions: saved.permissions || { ...DEFAULT_PERMISSIONS },
    installments: saved.installments || defaultInstallments(),
    audit_logs: saved.audit_logs || [],
    users: [],
    suppliers: [],
    customers: [],
    purchases: [],
    iphone_units: [],
    sales: [],
    cash_accounts: [],
    cash_transactions: [],
    price_approvals: [],
  };
}
