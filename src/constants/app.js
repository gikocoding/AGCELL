export const DB_KEY = 'AG_CELL_V9_1_DB';
export const THEME_KEY = 'AG_CELL_THEME';
export const SESSION_KEY = 'AG_CELL_SESSION_V9_1';

export const UNIT_STATUSES = ['PENDING', 'AVAILABLE', 'SOLD', 'GARANSI', 'RETURN'];
export const VISIBILITY_OPTIONS = ['Tampil ke Seller', 'Khusus Admin'];
export const OFFICIAL_CATEGORIES = ['iBox', 'Bea Cukai'];
export const INTERNAL_CATEGORIES = ['Inter', 'WiFi Only'];
export const ALL_CATEGORIES = [...OFFICIAL_CATEGORIES, ...INTERNAL_CATEGORIES];
export const WARRANTY_PRESETS = [0, 7, 14, 30, 60, 90, 180, 365];

export const IBOX_REGION_CODES = [
  { code: 'PA/A', label: 'PA/A — Resmi Indonesia' },
  { code: 'ID/A', label: 'ID/A — Resmi Indonesia' },
  { code: 'SA/A', label: 'SA/A — Resmi Indonesia' },
];
export const BEA_CUKAI_REG_OPTIONS = ['REGISTERED/KEMENPERIN', 'RESMI BEACUKAI'];
export const WARRANTY_STATUS_OPTIONS = [
  'Garansi Aktif', 'Garansi Habis', 'Garansi Tidak Diketahui', 'Tidak Ada Garansi', 'Perlu Pengecekan',
];

export const SIM_LOCKED_LABEL = 'SIM DIKUNCI — SIM LOCKED';
export const SIM_UNLOCKED_LABEL = 'TIDAK ADA PEMBATASAN SIM — NO SIM RESTRICTIONS';
export const LOCKED_CARRIER_OPTIONS = ['AT&T', 'T-Mobile', 'Verizon', 'Sprint', 'SoftBank', 'au KDDI', 'NTT DoCoMo', 'Lainnya'];
export const CARRIER_SETTING_STATUSES = ['Belum Disetting', 'Proses Setting', 'Siap Jual / Terverifikasi', 'Perlu Pengecekan'];

export const INDONESIAN_OPERATORS = [
  { id: 'Telkomsel', label: 'Telkomsel' },
  { id: 'by.U', label: 'by.U' },
  { id: 'Indosat / IM3', label: 'Indosat / IM3' },
  { id: 'Tri (3)', label: 'Tri (3)' },
  { id: 'XL', label: 'XL' },
  { id: 'AXIS', label: 'AXIS' },
  { id: 'Smartfren', label: 'Smartfren' },
];
export const ALL_OP_IDS = INDONESIAN_OPERATORS.map(o => o.id);
export const NON_ACTIVE_CONN_OPTIONS = ['Belum Aktivasi / Belum di-Unblock', 'Tidak Diketahui', 'Perlu Pemeriksaan'];
export const ACTIVATION_STATUS_OPTIONS = ['Belum Aktivasi', 'Sudah Aktivasi', 'Belum di-Unblock', 'Dalam Proses', 'Tidak Diketahui', 'Tidak Berlaku'];
export const CONDITION_PRESETS = ['Like New (99%)', 'Mulus (95-98%)', 'Good / Lecet Halus (90-94%)', 'Fair / Dent Ringan (85-89%)', 'Minus / Perlu Servis', 'BNIB / Sealed', 'CPO'];
