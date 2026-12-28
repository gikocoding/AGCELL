import { DEFAULT_PERMISSIONS, OFFICIAL_CATEGORIES } from '../constants/index.js';
import { isCoreTeamUser, isRegularSellerUser, sanitizeUnitForSeller } from '../lib/unitRules.js';

export const apiService = {
  getUnitsForUser(user, allUnits, permissions = DEFAULT_PERMISSIONS) {
    if (!user) return [];
    const nonDeleted = (allUnits || []).filter(u => !u.is_deleted);
    if (user.role === 'super_admin' || user.role === 'admin') return nonDeleted;
    // Seller role
    const visibleToSeller = nonDeleted.filter(u => u.visibility === 'Tampil ke Seller' || u.sold_by === user.id);
    if (isRegularSellerUser(user) && permissions.regularOfficialOnly) {
      return visibleToSeller
        .filter(u => OFFICIAL_CATEGORIES.includes(u.category))
        .map(sanitizeUnitForSeller);
    }
    if (isCoreTeamUser(user) && !permissions.coreAllCategories) {
      return visibleToSeller
        .filter(u => OFFICIAL_CATEGORIES.includes(u.category))
        .map(sanitizeUnitForSeller);
    }
    return visibleToSeller.map(sanitizeUnitForSeller);
  },

  assertCanSellUnit(user, unit, permissions = DEFAULT_PERMISSIONS) {
    if (!user) return { ok: false, status: 401, error: 'Unauthorized' };
    if (!unit || unit.is_deleted) return { ok: false, status: 404, error: 'Unit tidak ditemukan atau ada di Trash.' };
    if (user.role === 'admin') return { ok: false, status: 403, error: 'Admin bersifat Read-Only.' };
    if (user.role === 'seller') {
      if (unit.visibility !== 'Tampil ke Seller') {
        return { ok: false, status: 403, error: 'Akses ditolak: Unit khusus Admin.' };
      }
      if (isRegularSellerUser(user) && permissions.regularOfficialOnly && !OFFICIAL_CATEGORIES.includes(unit.category)) {
        return { ok: false, status: 403, error: 'Akses ditolak: Seller Reguler hanya dapat mengakses unit resmi (iBox & Bea Cukai).' };
      }
    }
    return { ok: true, status: 200 };
  },

  getSalesForUser(user, allSales) {
    if (!user) return [];
    if (user.role === 'super_admin' || user.role === 'admin') return allSales || [];
    return (allSales || []).filter(s => s.seller_id === user.id).map(({ capital_cost, toko_margin, ...safe }) => safe);
  },
};
