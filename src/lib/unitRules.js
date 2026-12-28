import { DEFAULT_PERMISSIONS, OFFICIAL_CATEGORIES, SIM_LOCKED_LABEL } from '../constants/index.js';

export function requiresSimAndActivation(unit) {
  if (!unit) return false;
  if (unit.category === 'iBox' || unit.category === 'WiFi Only') return false;
  if (unit.category === 'Bea Cukai' && unit.imei_reg_status === 'RESMI BEACUKAI') return false;
  return true;
}

export function isSimLockedStatus(simStatus) {
  return simStatus === SIM_LOCKED_LABEL || simStatus === 'SIM LOCKED';
}

export function isCoreTeamUser(user) {
  return user?.role === 'seller' && user?.seller_group === 'Core Team';
}

export function isRegularSellerUser(user) {
  return user?.role === 'seller' && user?.seller_group !== 'Core Team';
}

export function getSellerAccessBadge(unit, permissions = DEFAULT_PERMISSIONS) {
  if (unit.visibility !== 'Tampil ke Seller') {
    return { label: 'Khusus Admin', cls: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30' };
  }
  if (OFFICIAL_CATEGORIES.includes(unit.category)) {
    return { label: 'Reguler & Core Team', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
  }
  if (permissions.regularOfficialOnly) {
    return { label: 'Core Team Only', cls: 'bg-[#D4AF37]/20 text-[#F5D061] border-[#D4AF37]/40' };
  }
  return { label: 'Reguler & Core Team', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
}

export function sanitizeUnitForSeller(unit) {
  if (!unit) return null;
  const {
    capital_cost, initial_margin, actual_store_profit, additional_cost,
    supplier_id, supplier_name, internal_notes, stock_history, ...safe
  } = unit;
  return safe;
}
