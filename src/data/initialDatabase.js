import { DEFAULT_PERMISSIONS, DB_KEY } from "../constants/index.js";
import {
  DEFAULT_PROFIT_SPLIT,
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

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export function buildInitialDatabase() {
  const saved = read(LOCAL_KEY) || read(DB_KEY) || {};

  return {
    settings: { ...DEFAULT_SETTINGS },
    permissions: { ...DEFAULT_PERMISSIONS },
    installments: [],
    audit_logs: [],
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
