import { SIM_LOCKED_LABEL, SIM_UNLOCKED_LABEL } from "../constants/index.js";

export const CATEGORY_ENUM_TO_LABEL = {
  IBOX: "iBox",
  BEA_CUKAI: "Bea Cukai",
  INTER: "Inter",
  WIFI_ONLY: "WiFi Only",
};

export const CATEGORY_LABEL_TO_ENUM = {
  iBox: "IBOX",
  "Bea Cukai": "BEA_CUKAI",
  Inter: "INTER",
  "WiFi Only": "WIFI_ONLY",
};

export const VISIBILITY_ENUM_TO_LABEL = {
  TAMPIL_KE_SELLER: "Tampil ke Seller",
  KHUSUS_ADMIN: "Khusus Admin",
};

export const VISIBILITY_LABEL_TO_ENUM = {
  "Tampil ke Seller": "TAMPIL_KE_SELLER",
  "Khusus Admin": "KHUSUS_ADMIN",
};

export const SIM_ENUM_TO_LABEL = {
  LOCKED: SIM_LOCKED_LABEL,
  UNLOCKED: SIM_UNLOCKED_LABEL,
  NOT_APPLICABLE: "NOT APPLICABLE",
};

export const SIM_LABEL_TO_ENUM = {
  [SIM_LOCKED_LABEL]: "LOCKED",
  [SIM_UNLOCKED_LABEL]: "UNLOCKED",
  "NOT APPLICABLE": "NOT_APPLICABLE",
};

const num = (v) => (v === null || v === undefined ? v : Number(v));

export function unitFromBackend(u) {
  if (!u) return null;
  return {
    ...u,
    category: CATEGORY_ENUM_TO_LABEL[u.category] ?? u.category,
    visibility: VISIBILITY_ENUM_TO_LABEL[u.visibility] ?? u.visibility,
    sim_status: u.sim_status
      ? (SIM_ENUM_TO_LABEL[u.sim_status] ?? u.sim_status)
      : (u.sim_status ?? null),
    capital_cost: num(u.capital_cost),
    additional_cost: num(u.additional_cost),
    official_setor: num(u.official_setor),
    initial_margin: num(u.initial_margin),
    posting_price: num(u.posting_price),
    minimum_price: num(u.minimum_price),
    market_price_min: num(u.market_price_min),
    market_price_max: num(u.market_price_max),
    actual_selling_price: num(u.actual_selling_price),
    actual_store_profit: num(u.actual_store_profit),
    warrantyDays: u.warranty_days ?? 30,
    warrantyStartDate: u.warranty_start_at ?? null,
    warrantyEndDate: u.warranty_end_at ?? null,
    is_deleted: u.is_deleted ?? false,
    imei_2: u.imei_2 ?? "",
    warranty_expiry: u.warranty_expiry ?? "",
    locked_carrier: u.locked_carrier ?? "",
    carrier_setting_status: u.carrier_setting_status ?? "",
    carrier_notes: u.carrier_notes ?? "",
    uses_rsim: u.uses_rsim ?? "",
    activation_status: u.activation_status ?? null,
    post_activation_connectivity: u.post_activation_connectivity ?? null,
    post_activation_badge: u.post_activation_badge ?? null,
    current_connectivity: Array.isArray(u.current_connectivity)
      ? u.current_connectivity
      : [],
  };
}

export function settingsFromBackend(s) {
  return {
    storeName: s.store_name,
    tagline: s.tagline,
    storeAddress: s.store_address,
    storePhone: s.store_phone,
    unitWarrantyDays: s.unit_warranty_days,
    monthlyInstallment: Number(s.monthly_installment),
    coreTeamSplitEnabled: s.core_team_split_enabled,
    profitSplit: s.profitSplit,
    reserveSafeThreshold: Number(s.reserve_safe_threshold),
  };
}

export function unitToBackendPayload(p) {
  const out = {};
  const put = (k, v) => {
    if (v !== undefined) out[k] = v;
  };

  const mapSim = (v) => {
    if (v === null || v === undefined || v === "") return null;
    return SIM_LABEL_TO_ENUM[v] ?? v;
  };

  put("series", p.series);
  put("model", p.model);
  put("color", p.color);
  put("storage", p.storage);
  if (p.category !== undefined)
    put("category", CATEGORY_LABEL_TO_ENUM[p.category] ?? p.category);
  put("region_code", p.region_code);
  put("imei_1", p.imei_1);
  put("imei_reg_status", p.imei_reg_status === "" ? null : p.imei_reg_status);
  if (p.sim_status !== undefined) put("sim_status", mapSim(p.sim_status));
  if (p.locked_carrier !== undefined)
    put("locked_carrier", p.locked_carrier === "" ? null : p.locked_carrier);
  if (p.current_connectivity !== undefined)
    put("current_connectivity", p.current_connectivity);
  if (p.visibility !== undefined)
    put("visibility", VISIBILITY_LABEL_TO_ENUM[p.visibility] ?? p.visibility);
  if (p.capital_cost !== undefined) put("capital_cost", Number(p.capital_cost));
  if (p.official_setor !== undefined)
    put("official_setor", Number(p.official_setor));
  if (p.posting_price !== undefined)
    put("posting_price", Number(p.posting_price));
  if (p.minimum_price !== undefined)
    put("minimum_price", Number(p.minimum_price));
  if (p.battery_health !== undefined)
    put("battery_health", Number(p.battery_health));
  put("condition", p.condition);
  put("location", p.location);
  put("internal_notes", p.internal_notes);

  return out;
}

export function saleFromBackend(s) {
  if (!s) return null;
  return {
    ...s,
    category: CATEGORY_ENUM_TO_LABEL[s.category] ?? s.category,
    capital_cost: num(s.capital_cost),
    official_setor: num(s.official_setor),
    actual_selling_price: num(s.actual_selling_price),
    toko_margin: num(s.toko_margin),
    seller_spread: num(s.seller_spread),
  };
}

export function cashAccountFromBackend(a) {
  if (!a) return null;
  return {
    ...a,
    balance: num(a.balance),
  };
}

export function cashTransactionFromBackend(t) {
  if (!t) return null;
  return {
    ...t,
    amount: num(t.amount),
  };
}

export const SELLER_GROUP_LABEL_TO_ENUM = {
  "Regular Seller": "REGULAR_SELLER",
  "Core Team": "CORE_TEAM",
};

export const SELLER_GROUP_ENUM_TO_LABEL = {
  REGULAR_SELLER: "Regular Seller",
  CORE_TEAM: "Core Team",
};

export const ROLE_LABEL_TO_ENUM = {
  super_admin: "SUPER_ADMIN",
  admin: "ADMIN",
  seller: "SELLER",
};

export const ROLE_ENUM_TO_LABEL = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  SELLER: "seller",
};

export function userFromBackend(u) {
  if (!u) return null;
  return {
    ...u,
    role: ROLE_ENUM_TO_LABEL[u.role] ?? u.role,
    seller_group: u.seller_group
      ? (SELLER_GROUP_ENUM_TO_LABEL[u.seller_group] ?? u.seller_group)
      : null,
    target_margin: num(u.target_margin),
  };
}

export function userToBackendPayload(p) {
  const out = {};
  if (p.username !== undefined) out.username = p.username;
  if (p.name !== undefined) out.name = p.name;
  if (p.role !== undefined) out.role = ROLE_LABEL_TO_ENUM[p.role] ?? p.role;
  if (p.seller_group !== undefined) {
    out.seller_group = p.seller_group
      ? (SELLER_GROUP_LABEL_TO_ENUM[p.seller_group] ?? p.seller_group)
      : null;
  }
  if (p.password !== undefined) out.password = p.password;
  if (p.target_margin !== undefined)
    out.target_margin = Number(p.target_margin);
  if (p.active !== undefined) out.active = p.active;
  return out;
}

export function supplierFromBackend(s) {
  if (!s) return null;
  return { ...s };
}

export function customerFromBackend(c) {
  if (!c) return null;
  return { ...c };
}

export function purchaseFromBackend(pur) {
  if (!pur) return null;
  return {
    ...pur,
    total_cost: num(pur.total_cost),
    payable: num(pur.payable),
  };
}

export function getApiErrorMessage(err, fallback = "Terjadi kesalahan.") {
  if (!err?.response) return "Tidak dapat terhubung ke server.";
  const body = err.response.data?.error;
  if (!body) return fallback;
  if (Array.isArray(body.details) && body.details.length)
    return body.details.join(", ");
  if (Array.isArray(body.message)) return body.message.join(", ");
  return body.message || fallback;
}

export function installmentFromBackend(i) {
  return {
    month: i.month,
    due_date: i.due_date,
    amount: Number(i.amount),
    status: i.status === "PAID" ? "Sudah dibayar" : "Belum dibayar",
    paid_at: i.paid_at,
  };
}

export const auditFromBackend = (a) => ({
  id: a.id,
  at: a.at,
  user: a.actor_username,
  role: String(a.actor_role || "-").toLowerCase(),
  action: a.action,
  detail: a.detail,
});