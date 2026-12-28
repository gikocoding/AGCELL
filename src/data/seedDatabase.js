import { ALL_OP_IDS, DEFAULT_PERMISSIONS, OFFICIAL_CATEGORIES, SIM_LOCKED_LABEL, SIM_UNLOCKED_LABEL } from '../constants/index.js';
import { sha256Hex } from '../lib/crypto.js';
import { addDaysIso } from '../lib/format.js';
import { makeValidImei } from '../lib/imei.js';
import { DEFAULT_PROFIT_SPLIT } from '../lib/profitSplit.js';
import { isSimLockedStatus } from '../lib/unitRules.js';

export async function buildInitialUsers() {
  const mk = async (id, username, name, role, seller_group, pass, target = 0) => ({
    id, username, name, role, seller_group, target_margin: target,
    passwordHash: await sha256Hex(pass), demoPassRef: pass, active: true,
  });
  return Promise.all([
    mk('u_superadmin', 'superadmin', 'Owner / Super Admin', 'super_admin', null, 'Agcell2026!', 0),
    mk('u_admin', 'admin', 'Admin Monitor', 'admin', null, 'Admin2026!', 0),
    mk('u_alvin', 'alvin', 'Alvin', 'seller', 'Core Team', 'Seller2026!', 8000000),
    mk('u_melani', 'melani', 'Melani', 'seller', 'Core Team', 'Seller2026!', 4000000),
    mk('u_bagas', 'bagas', 'Bagas', 'seller', 'Core Team', 'Seller2026!', 3000000),
    mk('u_dipo', 'dipo', 'Dipo', 'seller', 'Core Team', 'Seller2026!', 1000000),
    mk('u_raka', 'raka', 'Raka', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_nanda', 'nanda', 'Nanda', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_fajar', 'fajar', 'Fajar', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_rizky', 'rizky', 'Rizky', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_sinta', 'sinta', 'Sinta', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_dimas', 'dimas', 'Dimas', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_putri', 'putri', 'Putri', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
    mk('u_yoga', 'yoga', 'Yoga', 'seller', 'Regular Seller', 'Seller2026!', 1750000),
  ]);
}

export async function buildSeedDatabase() {
  const users = await buildInitialUsers();
  const baseDate = new Date('2026-12-25T09:00:00.000Z');
  const daysAgo = (d) => new Date(baseDate.getTime() - d * 86400000).toISOString();

  // 12 SOLD/GARANSI units -> HPP = Rp61.000.000, Setor = Rp91.000.000, Margin = Rp30.000.000 EXACT
  // CRITICAL BRANDING: ALL 8 Regular Sellers sold STRICTLY iBox or Bea Cukai!
  const soldSpecs = [
    { id: 'u_s1', series: 'iPhone 15', model: 'iPhone 15 Pro Max', color: 'Natural Titanium', storage: '256GB', cat: 'iBox', reg: 'PA/A', modal: 8000000, setor: 16000000, actual: 16500000, seller: 'u_alvin', sellerName: 'Alvin', cust: 'c_1', status: 'GARANSI', d: 4, imei14: '35693803564380', cond: 'Like New (99%)', bh: 94 },
    { id: 'u_s2', series: 'iPhone 15', model: 'iPhone 15 Pro', color: 'Blue Titanium', storage: '128GB', cat: 'Bea Cukai', reg: 'LL/A', regStatus: 'RESMI BEACUKAI', modal: 6000000, setor: 10000000, actual: 10400000, seller: 'u_melani', sellerName: 'Melani', cust: 'c_2', status: 'GARANSI', d: 9, imei14: '35482910473621', cond: 'Like New (99%)', bh: 92 },
    { id: 'u_s3', series: 'iPhone 14', model: 'iPhone 14 Pro', color: 'Deep Purple', storage: '256GB', cat: 'Inter', reg: 'LL/A', sim: SIM_UNLOCKED_LABEL, act: 'Sudah Aktivasi', conn: ['ALL OPERATOR', ...ALL_OP_IDS], modal: 6000000, setor: 9000000, actual: 9350000, seller: 'u_bagas', sellerName: 'Bagas', cust: 'c_3', status: 'SOLD', d: 38, imei14: '35827364519283', cond: 'Mulus (95-98%)', bh: 89 },
    { id: 'u_s4', series: 'iPhone 13', model: 'iPhone 13', color: 'Midnight', storage: '128GB', cat: 'WiFi Only', reg: 'LL/A', modal: 5000000, setor: 6000000, actual: 6300000, seller: 'u_dipo', sellerName: 'Dipo', cust: 'c_4', status: 'SOLD', d: 42, imei14: '35291827364510', cond: 'Mulus (95-98%)', bh: 86 },
    // 8 Regular Sellers (STRICTLY iBox & Bea Cukai!)
    { id: 'u_s5', series: 'iPhone 13', model: 'iPhone 13 Pro', color: 'Sierra Blue', storage: '256GB', cat: 'iBox', reg: 'PA/A', modal: 5000000, setor: 6750000, actual: 7100000, seller: 'u_raka', sellerName: 'Raka', cust: 'c_5', status: 'SOLD', d: 34, imei14: '35918273645019', cond: 'Mulus (95-98%)', bh: 88 },
    { id: 'u_s6', series: 'iPhone 14', model: 'iPhone 14', color: 'Starlight', storage: '128GB', cat: 'Bea Cukai', reg: 'ZP/A', regStatus: 'REGISTERED/KEMENPERIN', sim: SIM_UNLOCKED_LABEL, act: 'Sudah Aktivasi', conn: ['ALL OPERATOR', ...ALL_OP_IDS], modal: 5000000, setor: 6750000, actual: 7050000, seller: 'u_nanda', sellerName: 'Nanda', cust: 'c_1', status: 'SOLD', d: 36, imei14: '35617283940512', cond: 'Like New (99%)', bh: 91 },
    { id: 'u_s7', series: 'iPhone 12', model: 'iPhone 12 Pro', color: 'Pacific Blue', storage: '128GB', cat: 'iBox', reg: 'ID/A', modal: 4000000, setor: 5750000, actual: 6000000, seller: 'u_fajar', sellerName: 'Fajar', cust: 'c_2', status: 'SOLD', d: 40, imei14: '35738291046572', cond: 'Good / Lecet Halus (90-94%)', bh: 85 },
    { id: 'u_s8', series: 'iPhone 13', model: 'iPhone 13 mini', color: 'Pink', storage: '128GB', cat: 'Bea Cukai', reg: 'SA/A', regStatus: 'RESMI BEACUKAI', modal: 4500000, setor: 6250000, actual: 6500000, seller: 'u_rizky', sellerName: 'Rizky', cust: 'c_3', status: 'SOLD', d: 44, imei14: '35192837465018', cond: 'Mulus (95-98%)', bh: 90 },
    { id: 'u_s9', series: 'iPhone 11', model: 'iPhone 11', color: 'Purple', storage: '128GB', cat: 'iBox', reg: 'PA/A', modal: 3500000, setor: 5250000, actual: 5500000, seller: 'u_sinta', sellerName: 'Sinta', cust: 'c_4', status: 'SOLD', d: 46, imei14: '35847362519402', cond: 'Good / Lecet Halus (90-94%)', bh: 83 },
    { id: 'u_s10', series: 'iPhone 12', model: 'iPhone 12', color: 'Blue', storage: '128GB', cat: 'Bea Cukai', reg: 'CH/A', regStatus: 'RESMI BEACUKAI', modal: 4500000, setor: 6250000, actual: 6550000, seller: 'u_dimas', sellerName: 'Dimas', cust: 'c_5', status: 'SOLD', d: 49, imei14: '35516273849506', cond: 'Mulus (95-98%)', bh: 87 },
    { id: 'u_s11', series: 'iPhone 14', model: 'iPhone 14 Plus', color: 'Midnight', storage: '256GB', cat: 'iBox', reg: 'ID/A', modal: 5500000, setor: 7250000, actual: 7600000, seller: 'u_putri', sellerName: 'Putri', cust: 'c_1', status: 'SOLD', d: 52, imei14: '35394857612034', cond: 'Like New (99%)', bh: 93 },
    { id: 'u_s12', series: 'iPhone 11', model: 'iPhone 11 Pro', color: 'Midnight Green', storage: '256GB', cat: 'Bea Cukai', reg: 'ZP/A', regStatus: 'RESMI BEACUKAI', modal: 4000000, setor: 5750000, actual: 6000000, seller: 'u_yoga', sellerName: 'Yoga', cust: 'c_2', status: 'SOLD', d: 55, imei14: '35674839201548', cond: 'Good / Lecet Halus (90-94%)', bh: 84 },
  ];

  // 8 ACTIVE/PENDING/RETURN units -> Modal = Rp44.000.000 EXACT
  const activeSpecs = [
    { id: 'u_a1', batch: 'po_1', series: 'iPhone 16', model: 'iPhone 16 Pro Max', color: 'Desert Titanium', storage: '256GB', cat: 'iBox', reg: 'PA/A', modal: 8000000, setor: 10500000, post: 11200000, minP: 10200000, imei14: '35901234567890', cond: 'BNIB / Sealed', bh: 100, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a2', batch: 'po_1', series: 'iPhone 16', model: 'iPhone 16', color: 'Ultramarine', storage: '128GB', cat: 'Bea Cukai', reg: 'ZP/A', regStatus: 'RESMI BEACUKAI', modal: 6000000, setor: 8200000, post: 8900000, minP: 8000000, imei14: '35812345678901', cond: 'Like New (99%)', bh: 98, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a3', batch: 'po_2', series: 'iPhone Air', model: 'iPhone Air', color: 'Sky Blue', storage: '256GB', cat: 'Bea Cukai', reg: 'LL/A', regStatus: 'REGISTERED/KEMENPERIN', sim: SIM_UNLOCKED_LABEL, act: 'Sudah Aktivasi', conn: ['ALL OPERATOR', ...ALL_OP_IDS], modal: 6500000, setor: 8800000, post: 9500000, minP: 8500000, imei14: '35723456789012', cond: 'Like New (99%)', bh: 99, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a4', batch: 'po_2', series: 'iPhone 17', model: 'iPhone 17 Pro', color: 'Cosmic Orange', storage: '256GB', cat: 'iBox', reg: 'ID/A', modal: 7000000, setor: 9600000, post: 10300000, minP: 9300000, imei14: '35634567890123', cond: 'BNIB / Sealed', bh: 100, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a5', batch: 'po_2', series: 'iPhone 18', model: 'iPhone 18 Pro', color: 'Burgundy', storage: '256GB', cat: 'Inter', reg: 'LL/A', sim: SIM_LOCKED_LABEL, locked_carrier: 'AT&T', carrier_setting_status: 'Proses Setting', carrier_notes: 'Setting AT&T dengan RSIM QPE sebelum serah terima.', uses_rsim: 'Ya', act: 'Belum Aktivasi', conn: ['Belum Aktivasi / Belum di-Unblock'], modal: 5500000, setor: 7600000, post: 8200000, minP: 7400000, imei14: '35545678901234', cond: 'Like New (99%)', bh: 97, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a6', batch: 'po_2', series: 'iPhone 13', model: 'iPhone 13 Pro', color: 'Alpine Green', storage: '256GB', cat: 'Inter', reg: 'J/A', sim: SIM_LOCKED_LABEL, locked_carrier: 'SoftBank', carrier_setting_status: 'Belum Disetting', carrier_notes: 'SoftBank JP butuh RSIM terbaru.', uses_rsim: 'Ya', act: 'Belum Aktivasi', conn: ['Telkomsel', 'by.U'], modal: 4000000, setor: 5600000, post: 6200000, minP: 5400000, imei14: '35456789012345', cond: 'Mulus (95-98%)', bh: 90, status: 'PENDING', vis: 'Tampil ke Seller' },
    { id: 'u_a7', batch: 'po_2', series: 'iPhone 13', model: 'iPhone 13 Pro', color: 'Sierra Blue', storage: '128GB', cat: 'Inter', reg: 'LL/A', sim: SIM_UNLOCKED_LABEL, act: 'Sudah Aktivasi', conn: ['ALL OPERATOR', ...ALL_OP_IDS], modal: 4500000, setor: 6200000, post: 6800000, minP: 6000000, imei14: '35367890123456', cond: 'Mulus (95-98%)', bh: 93, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
    { id: 'u_a8', batch: 'po_2', series: 'iPhone Duo', model: 'iPhone Duo', color: 'Night Sky', storage: '256GB', cat: 'WiFi Only', reg: 'LL/A', modal: 2500000, setor: 3600000, post: 4100000, minP: 3400000, imei14: '35278901234567', cond: 'Fair / Dent Ringan (85-89%)', bh: 86, status: 'AVAILABLE', vis: 'Tampil ke Seller' },
  ];

  const mkUnit = (s, isSold) => {
    const reqSim = s.cat === 'Inter' || (s.cat === 'Bea Cukai' && s.regStatus === 'REGISTERED/KEMENPERIN');
    const isWifi = s.cat === 'WiFi Only';
    const locked = reqSim && isSimLockedStatus(s.sim);
    const soldIso = isSold ? daysAgo(s.d) : null;
    return {
      id: s.id, batch_id: s.batch || 'po_1', is_deleted: false,
      supplier_id: OFFICIAL_CATEGORIES.includes(s.cat) ? 'sup_1' : 'sup_2',
      supplier_name: OFFICIAL_CATEGORIES.includes(s.cat) ? 'PT Erajaya / Distributor Resmi' : 'Global Mobile Importir',
      series: s.series, model: s.model, color: s.color, storage: s.storage, category: s.cat, region_code: s.reg,
      imei_1: makeValidImei(s.imei14), imei_2: '', serial_number: `DN${s.imei14.slice(-6)}AG`,
      condition: s.cond, battery_health: s.bh, cycle_count: Math.max(10, (100 - s.bh) * 28),
      completeness: s.cond.includes('BNIB') ? 'Fullset Segel' : 'Fullset Ori',
      warranty_status: s.cat === 'iBox' ? (s.bh >= 95 ? 'Garansi Aktif' : 'Garansi Habis') : 'Garansi Tidak Diketahui',
      warranty_expiry: s.cat === 'iBox' && s.bh >= 95 ? '2027-08-15' : '',
      imei_reg_status: s.cat === 'Bea Cukai' ? s.regStatus : null,
      sim_status: isWifi ? 'NOT APPLICABLE' : (reqSim ? s.sim : null),
      locked_carrier: locked ? (s.locked_carrier || 'AT&T') : '',
      carrier_setting_status: locked ? (s.carrier_setting_status || 'Belum Disetting') : '',
      carrier_notes: locked ? (s.carrier_notes || '') : '',
      uses_rsim: locked ? (s.uses_rsim || 'Ya') : 'Tidak Diketahui',
      current_connectivity: isWifi ? ['WiFi Only'] : (reqSim ? (s.conn || []) : []),
      activation_status: reqSim ? s.act : null,
      post_activation_connectivity: reqSim ? (isSold ? 'All Operator — Terverifikasi' : 'Belum Diketahui') : null,
      post_activation_badge: isSold ? 'TERVERIFIKASI' : 'ESTIMASI',
      capital_cost: s.modal, additional_cost: 0, official_setor: s.setor,
      initial_margin: s.setor - s.modal, posting_price: s.post || s.setor + 500000,
      minimum_price: s.minP || s.setor - 200000,
      market_price_min: s.setor - 100000, market_price_max: (s.post || s.setor + 500000) + 300000,
      actual_selling_price: isSold ? s.actual : null, actual_store_profit: isSold ? (s.setor - s.modal) : 0,
      status: isSold ? s.status : s.status, visibility: s.vis || 'Tampil ke Seller',
      location: 'Etalase Utama AG CELL', internal_notes: isSold ? 'Batch 1 terverifikasi.' : 'Stok aktif v9.1.',
      warrantyDays: 30, warrantyStartDate: soldIso, warrantyEndDate: soldIso ? addDaysIso(soldIso, 30) : null,
      sold_by: isSold ? s.seller : null, sold_by_name: isSold ? s.sellerName : null,
      customer_id: isSold ? s.cust : null,
      created_at: daysAgo(isSold ? 65 : 12), updated_at: daysAgo(isSold ? s.d : 2),
    };
  };

  return {
    version: '9.1', isDemoMode: true,
    settings: {
      storeName: 'AG CELL.id', tagline: 'DEFINED BY QUALITY.',
      storeAddress: 'Surabaya, Jawa Timur, Indonesia', storePhone: '0812-3456-7890',
      unitWarrantyDays: 30, monthlyInstallment: 5700000,
      coreTeamSplitEnabled: false,
      profitSplit: { ...DEFAULT_PROFIT_SPLIT },
      reserveSafeThreshold: 17100000,
    },
    permissions: { ...DEFAULT_PERMISSIONS },
    users,
    suppliers: [
      { id: 'sup_1', name: 'PT Erajaya / Distributor Resmi', phone: '021-5088-1000', address: 'Jakarta', status: 'ACTIVE', note: 'Unit resmi iBox & Bea Cukai' },
      { id: 'sup_2', name: 'Global Mobile Importir', phone: '0811-9000-2211', address: 'Batam / Surabaya', status: 'ACTIVE', note: 'Unit Inter AT&T & WiFi Only (Core Team)' },
    ],
    customers: [
      { id: 'c_1', name: 'Budi Santoso', phone: '0812-1111-2222', address: 'Surabaya' },
      { id: 'c_2', name: 'Andi Wijaya', phone: '0813-3333-4444', address: 'Sidoarjo' },
      { id: 'c_3', name: 'Dewi Lestari', phone: '0815-5555-6666', address: 'Malang' },
      { id: 'c_4', name: 'Rendra Pratama', phone: '0817-7777-8888', address: 'Gresik' },
      { id: 'c_5', name: 'Citra Kirana', phone: '0818-9999-0000', address: 'Surabaya' },
    ],
    purchases: [
      { id: 'po_1', code: 'PO-2026-001', date: daysAgo(65), supplier_name: 'PT Erajaya / Distributor Resmi', unit_count: 14, total_cost: 75000000, status: 'RECEIVED', payable: 0, note: 'Batch 1 Modal Kerja Awal (Rp75jt)' },
      { id: 'po_2', code: 'PO-2026-002', date: daysAgo(12), supplier_name: 'Global Mobile Importir', unit_count: 6, total_cost: 30000000, status: 'RECEIVED', payable: 0, note: 'Batch 2 Reinvestasi Kas (Rp30jt)' },
    ],
    iphone_units: [...soldSpecs.map(s => mkUnit(s, true)), ...activeSpecs.map(a => mkUnit(a, false))],
    sales: soldSpecs.map((s, idx) => ({
      id: `sale_${idx + 1}`, invoice: `INV-2026-${String(idx + 1).padStart(3, '0')}`,
      unit_id: s.id, model: s.model, color: s.color, storage: s.storage, category: s.cat,
      imei_1: makeValidImei(s.imei14), seller_id: s.seller, seller_name: s.sellerName, customer_id: s.cust,
      capital_cost: s.modal, official_setor: s.setor, actual_selling_price: s.actual,
      toko_margin: s.setor - s.modal, seller_spread: s.actual - s.setor,
      payment_method: idx % 2 === 0 ? 'BANK' : 'CASH', status: 'VERIFIED', created_at: daysAgo(s.d),
    })),
    // Strictly BANK & CASH only (Zero QRIS & Zero E-Wallet!)
    cash_accounts: [
      { id: 'acc_bca', name: 'BCA Operasional', type: 'BANK', balance: 46000000 },
      { id: 'acc_cash', name: 'Kas Tunai Toko', type: 'CASH', balance: 15000000 },
      { id: 'acc_res', name: 'Dana Cadangan Darurat (BANK)', type: 'RESERVE', balance: 25000000 },
    ],
    cash_transactions: [
      { id: 'tx_1', date: daysAgo(70), type: 'IN', category: 'Modal Awal', account_id: 'acc_bca', amount: 75000000, note: 'Alokasi 75% modal pembelian unit' },
      { id: 'tx_2', date: daysAgo(70), type: 'IN', category: 'Modal Awal', account_id: 'acc_res', amount: 25000000, note: 'Alokasi 25% dana cadangan 3 bulan' },
      { id: 'tx_3', date: daysAgo(65), type: 'OUT', category: 'Pembelian Stok', account_id: 'acc_bca', amount: 75000000, note: 'PO-2026-001 Batch 1' },
      { id: 'tx_4', date: daysAgo(20), type: 'IN', category: 'Setoran Penjualan', account_id: 'acc_bca', amount: 76000000, note: 'Setoran penjualan via BANK' },
      { id: 'tx_5', date: daysAgo(20), type: 'IN', category: 'Setoran Penjualan', account_id: 'acc_cash', amount: 15000000, note: 'Setoran penjualan via CASH' },
      { id: 'tx_6', date: daysAgo(12), type: 'OUT', category: 'Pembelian Stok', account_id: 'acc_bca', amount: 30000000, note: 'PO-2026-002 Batch 2' },
    ],
    installments: Array.from({ length: 24 }, (_, idx) => ({
      month: idx + 1, due_date: addDaysIso('2027-01-05T00:00:00.000Z', idx * 30), amount: 5700000, status: 'Belum dibayar', paid_at: null,
    })),
    price_approvals: [],
    audit_logs: [{ id: 'al_1', at: daysAgo(65), user: 'superadmin', role: 'super_admin', action: 'SYSTEM_INIT', detail: 'AG CELL v9.1 initialized (Rp130.000.000 exact, BANK/CASH only, two-tier Seller catalog).' }],
  };
}
