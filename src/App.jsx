import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, FileText, History, LayoutDashboard, Settings, ShoppingBag, ShoppingCart, Smartphone, Users, Wallet,
} from 'lucide-react';
import {
  ALL_CATEGORIES, DB_KEY, DEFAULT_PERMISSIONS, INTERNAL_CATEGORIES,
  OFFICIAL_CATEGORIES, SESSION_KEY, THEME_KEY,
} from './constants/index.js';
import { buildSeedDatabase } from './data/seedDatabase.js';
import { sha256Hex } from './lib/crypto.js';
import { addDaysIso, formatRp } from './lib/format.js';
import { analyzeImeiLuhn } from './lib/imei.js';
import { DEFAULT_PROFIT_SPLIT, normalizeProfitSplit } from './lib/profitSplit.js';
import { isCoreTeamUser, isRegularSellerUser, isSimLockedStatus, requiresSimAndActivation } from './lib/unitRules.js';
import { apiService } from './services/apiService.js';
import { AppContext } from './context/AppContext.jsx';
import CustomScrollbarStyles from './components/ui/CustomScrollbarStyles.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Topbar from './components/layout/Topbar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import StockPage from './pages/StockPage.jsx';
import MasterDataPage from './pages/MasterDataPage.jsx';
import PosPage from './pages/PosPage.jsx';
import SellerHistoryPage from './pages/SellerHistoryPage.jsx';
import PurchasingPage from './pages/PurchasingPage.jsx';
import SellersPage from './pages/SellersPage.jsx';
import FinancePage from './pages/FinancePage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import SystemPage from './pages/SystemPage.jsx';
import UnitDetailModal from './components/modals/UnitDetailModal.jsx';
import UnitFormModal from './components/modals/UnitFormModal.jsx';
import MasterEntityModal from './components/modals/MasterEntityModal.jsx';
import PurchaseFormModal from './components/modals/PurchaseFormModal.jsx';

export default function App() {
  const [dark, setDark] = useState(() => {
    try { const s = localStorage.getItem(THEME_KEY); return s ? s === 'dark' : true; } catch { return true; }
  });
  const [db, setDb] = useState(null);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Login
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');

  // Stock filters & Core Team Quick Tab
  const [coreViewTab, setCoreViewTab] = useState('all'); // 'all' | 'official' | 'internal'
  const [stockSubTab, setStockSubTab] = useState('list'); // 'list' | 'trash' | 'warranty'
  const [stockSearch, setStockSearch] = useState('');
  const [stockSeriesFilter, setStockSeriesFilter] = useState('ALL');
  const [stockModelFilter, setStockModelFilter] = useState('');
  const [stockCatFilter, setStockCatFilter] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState('ALL');
  const [stockSimFilter, setStockSimFilter] = useState('ALL');
  const [bulkIds, setBulkIds] = useState([]);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [detailUnit, setDetailUnit] = useState(null);

  // POS
  const [posModelFilter, setPosModelFilter] = useState('');
  const [posUnitId, setPosUnitId] = useState('');
  const [posPrice, setPosPrice] = useState(0);
  const [posExtraCost, setPosExtraCost] = useState(0);
  const [posPayMethod, setPosPayMethod] = useState('BANK');
  const [posCustId, setPosCustId] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  // Sub-tabs
  const [masterSubTab, setMasterSubTab] = useState('sellers');
  const [sellerSubTab, setSellerSubTab] = useState('consolidated');
  const [financeSubTab, setFinanceSubTab] = useState('overview');
  const [reportType, setReportType] = useState('sales');
  const [systemSubTab, setSystemSubTab] = useState('users');

  // Simulator
  const [simMargin, setSimMargin] = useState(30000000);
  const [simInstallment, setSimInstallment] = useState(5700000);
  const [simCoreEnabled, setSimCoreEnabled] = useState(false);

  // Finance manual tx
  const [txForm, setTxForm] = useState({ type: 'IN', account_id: 'acc_bca', category: 'Operasional', amount: 0, note: '' });

  // Master Data & Purchasing modals
  const [masterModal, setMasterModal] = useState(null); // { type, item }
  const [purchaseModal, setPurchaseModal] = useState(null); // { item }

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => { try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {} }, [dark]);

  useEffect(() => {
    let alive = true;
    (async () => {
      let loaded = null;
      try { const raw = localStorage.getItem(DB_KEY); if (raw) loaded = JSON.parse(raw); } catch {}
      if (!loaded || !loaded.iphone_units) loaded = await buildSeedDatabase();
      if (loaded.settings) {
        const ps = loaded.settings.profitSplit;
        const legacyDefault = ps && Number(ps.founder) === 40 && Number(ps.investor) === 40 && Number(ps.coreTeam || 0) === 0 && Number(ps.companyCash) === 20;
        loaded.settings.profitSplit = normalizeProfitSplit(legacyDefault ? DEFAULT_PROFIT_SPLIT : ps);
      }
      if (!alive) return;
      setDb(loaded);
      try { localStorage.setItem(DB_KEY, JSON.stringify(loaded)); } catch {}
      try {
        const s = localStorage.getItem(SESSION_KEY);
        if (s) {
          const found = loaded.users.find(u => u.id === JSON.parse(s).id && u.active);
          if (found) { setUser(found); setActiveTab(found.role === 'seller' ? 'stock' : 'dashboard'); }
        }
      } catch {}
    })();
    return () => { alive = false; };
  }, []);

  const updateDb = useCallback((updater) => {
    setDb(prev => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(DB_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const isSuperAdmin = user?.role === 'super_admin';
  const isAdmin = user?.role === 'admin';
  const isSeller = user?.role === 'seller';
  const isCoreTeam = isCoreTeamUser(user);
  const isRegularSeller = isRegularSellerUser(user);
  const perms = db?.permissions || DEFAULT_PERMISSIONS;

  const addAudit = useCallback((action, detail) => {
    updateDb(prev => ({
      ...prev,
      audit_logs: [{ id: 'al_' + Date.now(), at: new Date().toISOString(), user: user?.username || 'sys', role: user?.role || '-', action, detail }, ...(prev.audit_logs || []).slice(0, 299)],
    }));
  }, [updateDb, user]);

  // Strict RBAC-filtered units from apiService
  const roleUnits = useMemo(() => db ? apiService.getUnitsForUser(user, db.iphone_units, perms) : [], [db, user, perms]);

  // Core Team quick tab counts
  const coreCounts = useMemo(() => ({
    all: roleUnits.length,
    official: roleUnits.filter(u => OFFICIAL_CATEGORIES.includes(u.category)).length,
    internal: roleUnits.filter(u => INTERNAL_CATEGORIES.includes(u.category)).length,
  }), [roleUnits]);

  // Reset category filter if Regular Seller somehow had Inter/WiFi selected
  useEffect(() => {
    if (isRegularSeller && INTERNAL_CATEGORIES.includes(stockCatFilter)) setStockCatFilter('ALL');
  }, [isRegularSeller, stockCatFilter]);

  const filteredStock = useMemo(() => {
    return roleUnits.filter(u => {
      if (isCoreTeam) {
        if (coreViewTab === 'official' && !OFFICIAL_CATEGORIES.includes(u.category)) return false;
        if (coreViewTab === 'internal' && !INTERNAL_CATEGORIES.includes(u.category)) return false;
      }
      if (stockSeriesFilter !== 'ALL' && u.series !== stockSeriesFilter) return false;
      if (stockModelFilter && u.model !== stockModelFilter) return false;
      if (stockCatFilter !== 'ALL' && u.category !== stockCatFilter) return false;
      if (stockStatusFilter !== 'ALL' && u.status !== stockStatusFilter) return false;
      if (stockSimFilter !== 'ALL' && !isRegularSeller) {
        if (stockSimFilter === 'LOCKED' && !(requiresSimAndActivation(u) && isSimLockedStatus(u.sim_status))) return false;
        if (stockSimFilter === 'ATT' && !(u.category === 'Inter' && isSimLockedStatus(u.sim_status) && u.locked_carrier === 'AT&T')) return false;
        if (stockSimFilter === 'UNLOCKED' && !(requiresSimAndActivation(u) && !isSimLockedStatus(u.sim_status))) return false;
      }
      if (stockSearch.trim()) {
        const q = stockSearch.toLowerCase();
        const hay = `${u.model} ${u.series} ${u.color} ${u.storage} ${u.imei_1} ${u.category} ${u.region_code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roleUnits, isCoreTeam, isRegularSeller, coreViewTab, stockSeriesFilter, stockModelFilter, stockCatFilter, stockStatusFilter, stockSimFilter, stockSearch]);

  const trashUnits = useMemo(() => db ? db.iphone_units.filter(u => u.is_deleted) : [], [db]);

  // Exact Reconciliation Metrics
  const metrics = useMemo(() => {
    if (!db) return null;
    const liveUnits = db.iphone_units.filter(u => !u.is_deleted);
    const activeStock = liveUnits.filter(u => ['AVAILABLE', 'PENDING', 'RETURN'].includes(u.status));
    const verifiedSales = db.sales.filter(s => s.status === 'VERIFIED');
    const opCash = db.cash_accounts.filter(a => a.type === 'BANK' || a.type === 'CASH').reduce((s, a) => s + a.balance, 0);
    const resCash = db.cash_accounts.filter(a => a.type === 'RESERVE').reduce((s, a) => s + a.balance, 0);
    const activeStockModal = activeStock.reduce((s, u) => s + u.capital_cost, 0);
    const revenue = verifiedSales.reduce((s, x) => s + x.official_setor, 0);
    const hpp = verifiedSales.reduce((s, x) => s + x.capital_cost, 0);
    const margin = revenue - hpp;
    const coreMargin = verifiedSales.filter(s => db.users.find(u => u.id === s.seller_id)?.seller_group === 'Core Team').reduce((s, x) => s + x.toko_margin, 0);
    const regMargin = verifiedSales.filter(s => db.users.find(u => u.id === s.seller_id)?.seller_group === 'Regular Seller').reduce((s, x) => s + x.toko_margin, 0);
    return {
      totalUnits: liveUnits.length,
      available: liveUnits.filter(u => u.status === 'AVAILABLE').length,
      pending: liveUnits.filter(u => u.status === 'PENDING').length,
      sold: liveUnits.filter(u => u.status === 'SOLD').length,
      garansi: liveUnits.filter(u => u.status === 'GARANSI').length,
      returned: liveUnits.filter(u => u.status === 'RETURN').length,
      opCash, resCash, activeStockModal, totalEquity: opCash + activeStockModal + resCash,
      revenue, hpp, margin, coreMargin, regMargin,
      paidInst: db.installments.filter(i => i.status === 'Sudah dibayar').reduce((s, i) => s + i.amount, 0),
      remInst: db.installments.filter(i => i.status !== 'Sudah dibayar').reduce((s, i) => s + i.amount, 0),
    };
  }, [db]);

  const sellerStats = useMemo(() => {
    if (!db) return [];
    return db.users.filter(u => u.role === 'seller').map(u => {
      const my = db.sales.filter(s => s.seller_id === u.id && s.status === 'VERIFIED');
      const margin = my.reduce((s, x) => s + x.toko_margin, 0);
      const spread = my.reduce((s, x) => s + x.seller_spread, 0);
      return { ...u, unitCount: my.length, margin, spread, pct: u.target_margin > 0 ? Math.round((margin / u.target_margin) * 100) : 0 };
    }).sort((a, b) => b.margin - a.margin);
  }, [db]);

  // Automated Self-Test QC Suite (incl. Regular Seller vs Core Team Isolation!)
  const selfTests = useMemo(() => {
    if (!db || !metrics) return [];
    const raka = db.users.find(u => u.username === 'raka');
    const alvin = db.users.find(u => u.username === 'alvin');
    const rakaUnits = apiService.getUnitsForUser(raka, db.iphone_units, perms);
    const alvinUnits = apiService.getUnitsForUser(alvin, db.iphone_units, perms);
    const interUnit = db.iphone_units.find(u => u.category === 'Inter' && !u.is_deleted);
    const rakaSellInter = interUnit ? apiService.assertCanSellUnit(raka, interUnit, perms) : { status: 403 };
    const zeroLeakAlvin = alvinUnits.every(u => !('capital_cost' in u) && !('supplier_id' in u) && !('initial_margin' in u));
    const rakaNoInternal = rakaUnits.every(u => OFFICIAL_CATEGORIES.includes(u.category));
    const alvinHasAll4 = ALL_CATEGORIES.every(c => alvinUnits.some(u => u.category === c));
    const luhnOk = db.iphone_units.every(u => analyzeImeiLuhn(u.imei_1).valid);
    const uniqueOk = new Set(db.iphone_units.map(u => u.imei_1)).size === db.iphone_units.length;
    const bankCashOnly = db.cash_accounts.every(a => ['BANK', 'CASH', 'RESERVE'].includes(a.type));

    return [
      { name: 'Raka (Regular Seller) = 0 unit Inter & 0 WiFi Only', pass: rakaNoInternal, detail: `${rakaUnits.length} unit resmi` },
      { name: 'Raka mencoba jual unit Inter → 403 Forbidden', pass: rakaSellInter.status === 403, detail: `HTTP ${rakaSellInter.status}` },
      { name: 'Alvin (Core Team) melihat semua 4 kategori', pass: alvinHasAll4, detail: `${alvinUnits.length} unit (4 kat)` },
      { name: 'Alvin Zero Leakage (tanpa Modal/Margin/Supplier)', pass: zeroLeakAlvin, detail: 'DTO Clean' },
      { name: 'Rekonsiliasi Aset Demo = Rp130.000.000', pass: metrics.totalEquity === 130000000, detail: formatRp(metrics.totalEquity) },
      { name: 'Margin Toko = Rp30.000.000 (Core 16jt + Reg 14jt)', pass: metrics.margin === 30000000 && metrics.coreMargin === 16000000 && metrics.regMargin === 14000000, detail: formatRp(metrics.margin) },
      { name: '100% IMEI Valid Rumus 5-Langkah Luhn & Unik', pass: luhnOk && uniqueOk, detail: `${db.iphone_units.length} IMEI` },
      { name: 'Rekening strictly BANK & CASH (Zero QRIS/E-Wallet)', pass: bankCashOnly, detail: 'OK' },
    ];
  }, [db, metrics, perms]);

  const handleLogin = async (e) => {
    e.preventDefault(); setLoginErr('');
    if (!db) return;
    const hash = await sha256Hex(loginPass);
    const found = db.users.find(u => u.username.toLowerCase() === loginUser.trim().toLowerCase() && u.passwordHash === hash);
    if (!found) return setLoginErr('Username atau password salah.');
    if (!found.active) return setLoginErr('Akun dinonaktifkan.');
    setUser(found);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ id: found.id })); } catch {}
    setActiveTab(found.role === 'seller' ? 'stock' : 'dashboard');
    notify(`Selamat datang, ${found.name}!`);
  };

  const handleLogout = () => { setUser(null); try { localStorage.removeItem(SESSION_KEY); } catch {} };

  const handlePosSubmit = (e) => {
    e.preventDefault();
    const rawUnit = db.iphone_units.find(u => u.id === posUnitId);
    const check = apiService.assertCanSellUnit(user, rawUnit, perms);
    if (!check.ok) return notify(check.error, 'error');
    const price = Number(posPrice || 0);
    if (isSeller && price < rawUnit.minimum_price) {
      return notify(`Harga di bawah minimum (${formatRp(rawUnit.minimum_price)}).`, 'error');
    }
    const nowIso = new Date().toISOString();
    const saleObj = {
      id: 'sale_' + Date.now(), invoice: `INV-2026-${String(db.sales.length + 1).padStart(3, '0')}`,
      unit_id: rawUnit.id, model: rawUnit.model, color: rawUnit.color, storage: rawUnit.storage,
      category: rawUnit.category, imei_1: rawUnit.imei_1, seller_id: user.id, seller_name: user.name,
      customer_id: posCustId || null, capital_cost: rawUnit.capital_cost, official_setor: rawUnit.official_setor,
      actual_selling_price: price, toko_margin: rawUnit.official_setor - rawUnit.capital_cost,
      seller_spread: price - rawUnit.official_setor - Number(posExtraCost || 0),
      payment_method: posPayMethod, status: isSeller ? 'PENDING' : 'VERIFIED', created_at: nowIso,
    };
    const accId = posPayMethod === 'CASH' ? 'acc_cash' : 'acc_bca';
    updateDb(prev => ({
      ...prev,
      sales: [saleObj, ...prev.sales],
      iphone_units: prev.iphone_units.map(u => u.id === rawUnit.id ? {
        ...u, status: isSeller ? 'PENDING' : 'GARANSI', sold_by: user.id, sold_by_name: user.name,
        warrantyStartDate: isSeller ? null : nowIso, warrantyEndDate: isSeller ? null : addDaysIso(nowIso, db.settings.unitWarrantyDays),
      } : u),
      cash_accounts: isSeller ? prev.cash_accounts : prev.cash_accounts.map(a => a.id === accId ? { ...a, balance: a.balance + rawUnit.official_setor } : a),
      cash_transactions: isSeller ? prev.cash_transactions : [{ id: 'tx_' + Date.now(), date: nowIso, type: 'IN', category: 'Setoran Penjualan', account_id: accId, amount: rawUnit.official_setor, note: `${saleObj.invoice} — ${rawUnit.model}` }, ...prev.cash_transactions],
    }));
    setReceiptOrder(saleObj); setPosUnitId(''); setPosPrice(0); setPosExtraCost(0);
    addAudit('POS_SALE', `${saleObj.invoice} ${rawUnit.model} (${saleObj.status})`);
    notify(isSeller ? `Transaksi ${saleObj.invoice} diajukan (PENDING).` : `Transaksi ${saleObj.invoice} selesai!`);
  };

  const handleVerifySale = (sale) => {
    if (!isSuperAdmin) return;
    const accId = sale.payment_method === 'CASH' ? 'acc_cash' : 'acc_bca';
    const nowIso = new Date().toISOString();
    updateDb(prev => ({
      ...prev,
      sales: prev.sales.map(s => s.id === sale.id ? { ...s, status: 'VERIFIED' } : s),
      iphone_units: prev.iphone_units.map(u => u.id === sale.unit_id ? { ...u, status: 'GARANSI', warrantyStartDate: nowIso, warrantyEndDate: addDaysIso(nowIso, db.settings.unitWarrantyDays) } : u),
      cash_accounts: prev.cash_accounts.map(a => a.id === accId ? { ...a, balance: a.balance + sale.official_setor } : a),
      cash_transactions: [{ id: 'tx_' + Date.now(), date: nowIso, type: 'IN', category: 'Setoran Penjualan', account_id: accId, amount: sale.official_setor, note: `Verifikasi ${sale.invoice}` }, ...prev.cash_transactions],
    }));
    addAudit('VERIFY_SALE', `${sale.invoice} masuk ${accId}`);
    notify(`${sale.invoice} terverifikasi & masuk Kas!`);
  };

  const handleToggleSellerGroup = (userId) => {
    if (!isSuperAdmin) return;
    updateDb(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, seller_group: u.seller_group === 'Core Team' ? 'Regular Seller' : 'Core Team' } : u),
    }));
    addAudit('CHANGE_SELLER_GROUP', `Ubah grup seller ${userId}`);
    notify('Grup seller diubah! Akses katalog langsung diperbarui.');
  };

  const handleSoftDelete = (unit) => {
    if (!isSuperAdmin) return;
    updateDb(prev => ({ ...prev, iphone_units: prev.iphone_units.map(u => u.id === unit.id ? { ...u, is_deleted: true } : u) }));
    addAudit('SOFT_DELETE', `Pindah ke Trash: ${unit.model} (${unit.imei_1})`);
    notify(`${unit.model} dipindahkan ke Trash.`);
  };

  const handleRestoreUnit = (unit) => {
    if (!isSuperAdmin) return;
    updateDb(prev => ({ ...prev, iphone_units: prev.iphone_units.map(u => u.id === unit.id ? { ...u, is_deleted: false } : u) }));
    addAudit('RESTORE_UNIT', `Restore dari Trash: ${unit.model}`);
    notify(`${unit.model} dipulihkan.`);
  };

  const handleBulkUpdate = (field, val) => {
    if (!isSuperAdmin || bulkIds.length === 0) return;
    updateDb(prev => ({ ...prev, iphone_units: prev.iphone_units.map(u => bulkIds.includes(u.id) ? { ...u, [field]: val } : u) }));
    addAudit('BULK_EDIT', `${bulkIds.length} unit → ${field}=${val}`);
    setBulkIds([]); notify(`${bulkIds.length} unit berhasil diperbarui.`);
  };

  const handleSaveMaster = async (type, payload, item) => {
    if (!isSuperAdmin) return;
    if (type === 'seller') {
      const username = String(payload.username || '').trim();
      const name = String(payload.name || '').trim();
      const seller_group = payload.seller_group || 'Regular Seller';
      const target_margin = Number(payload.target_margin) || 0;
      const password = String(payload.password || '');
      if (item) {
        let passwordPatch = {};
        if (password) {
          passwordPatch = { passwordHash: await sha256Hex(password), demoPassRef: password };
        }
        updateDb(prev => ({
          ...prev,
          users: prev.users.map(u => u.id === item.id ? { ...u, name, username, seller_group, target_margin, ...passwordPatch } : u),
        }));
        addAudit('UPDATE_SELLER', `${name} (@${username}) — ${seller_group}`);
        notify('Data seller diperbarui.');
      } else {
        const nu = {
          id: 'u_' + Date.now(), username, name, role: 'seller', seller_group, target_margin,
          passwordHash: await sha256Hex(password), demoPassRef: password, active: true,
        };
        updateDb(prev => ({ ...prev, users: [...prev.users, nu] }));
        addAudit('CREATE_SELLER', `${name} (@${username}) — ${seller_group}`);
        notify('Seller baru ditambahkan.');
      }
      return;
    }
    if (type === 'supplier') {
      const data = {
        name: String(payload.name || '').trim(),
        phone: String(payload.phone || '').trim(),
        address: String(payload.address || '').trim(),
        status: payload.status || 'ACTIVE',
        note: String(payload.note || '').trim(),
      };
      if (item) {
        updateDb(prev => ({ ...prev, suppliers: prev.suppliers.map(s => s.id === item.id ? { ...s, ...data } : s) }));
        addAudit('UPDATE_SUPPLIER', data.name);
        notify('Data supplier diperbarui.');
      } else {
        const ns = { id: 'sup_' + Date.now(), ...data };
        updateDb(prev => ({ ...prev, suppliers: [...prev.suppliers, ns] }));
        addAudit('CREATE_SUPPLIER', data.name);
        notify('Supplier baru ditambahkan.');
      }
      return;
    }
    if (type === 'customer') {
      const data = {
        name: String(payload.name || '').trim(),
        phone: String(payload.phone || '').trim(),
        address: String(payload.address || '').trim(),
      };
      if (item) {
        updateDb(prev => ({ ...prev, customers: prev.customers.map(c => c.id === item.id ? { ...c, ...data } : c) }));
        addAudit('UPDATE_CUSTOMER', data.name);
        notify('Data customer diperbarui.');
      } else {
        const nc = { id: 'c_' + Date.now(), ...data };
        updateDb(prev => ({ ...prev, customers: [...prev.customers, nc] }));
        addAudit('CREATE_CUSTOMER', data.name);
        notify('Customer baru ditambahkan.');
      }
    }
  };

  const handleDeleteMaster = (type, item) => {
    if (!isSuperAdmin || !item) return;
    const label = type === 'seller' ? item.name : item.name;
    if (!window.confirm(`Hapus ${type} "${label}"?`)) return;
    if (type === 'seller') {
      updateDb(prev => ({ ...prev, users: prev.users.filter(u => u.id !== item.id) }));
      addAudit('DELETE_SELLER', `${item.name} (@${item.username})`);
      notify('Seller dihapus.');
    } else if (type === 'supplier') {
      updateDb(prev => ({ ...prev, suppliers: prev.suppliers.filter(s => s.id !== item.id) }));
      addAudit('DELETE_SUPPLIER', item.name);
      notify('Supplier dihapus.');
    } else if (type === 'customer') {
      updateDb(prev => ({ ...prev, customers: prev.customers.filter(c => c.id !== item.id) }));
      addAudit('DELETE_CUSTOMER', item.name);
      notify('Customer dihapus.');
    }
  };

  const handleSavePurchase = (payload, item) => {
    if (isSeller) return;
    if (item) {
      updateDb(prev => ({ ...prev, purchases: prev.purchases.map(p => p.id === item.id ? { ...p, ...payload, updated_at: new Date().toISOString() } : p) }));
      addAudit('UPDATE_PURCHASE', `${payload.code} — ${payload.supplier_name}`);
      notify(`${payload.code} diperbarui.`);
    } else {
      const np = { ...payload, id: 'po_' + Date.now(), created_at: new Date().toISOString() };
      updateDb(prev => ({ ...prev, purchases: [np, ...prev.purchases] }));
      addAudit('CREATE_PURCHASE', `${payload.code} — ${payload.supplier_name}`);
      notify(`${payload.code} ditambahkan.`);
    }
  };

  const handleDeletePurchase = (purchase) => {
    if (isSeller || !purchase) return;
    if (!window.confirm(`Hapus PO "${purchase.code}"?`)) return;
    updateDb(prev => ({ ...prev, purchases: prev.purchases.filter(p => p.id !== purchase.id) }));
    addAudit('DELETE_PURCHASE', `${purchase.code} — ${purchase.supplier_name}`);
    notify(`${purchase.code} dihapus.`);
  };

  const handleToggleInstallmentPaid = (inst) => {
    if (!isSuperAdmin || !inst) return;
    const markPaid = inst.status !== 'Sudah dibayar';
    const nowIso = new Date().toISOString();
    updateDb(prev => ({
      ...prev,
      installments: prev.installments.map(i => i.month === inst.month ? { ...i, status: markPaid ? 'Sudah dibayar' : 'Belum dibayar', paid_at: markPaid ? nowIso : null } : i),
    }));
    addAudit(markPaid ? 'INSTALLMENT_PAID' : 'INSTALLMENT_UNPAID', `Cicilan ke-${inst.month} ${formatRp(inst.amount)}`);
    notify(markPaid ? `Cicilan ke-${inst.month} ditandai sudah dibayar.` : `Status cicilan ke-${inst.month} dikembalikan ke belum dibayar.`);
  };

  const handleSaveProfitSplit = (split) => {
    if (!isSuperAdmin) return;
    const clean = normalizeProfitSplit(split);
    updateDb(prev => ({ ...prev, settings: { ...prev.settings, profitSplit: clean } }));
    addAudit('PROFIT_SPLIT_UPDATE', `Founder ${clean.founder}% | Investor ${clean.investor}% | Core Team ${clean.coreTeam}% | Kas ${clean.companyCash}%`);
    notify('Pengaturan bagi hasil diperbarui.');
  };

  const bgMain = dark ? 'bg-[#0B0B0D] text-zinc-100' : 'bg-[#F8F7F4] text-zinc-900';
  const card = dark ? 'bg-[#141416] border border-white/10' : 'bg-white border border-zinc-200 shadow-sm';
  const subText = dark ? 'text-zinc-400' : 'text-zinc-500';
  const inputCls = dark ? 'bg-black/50 border border-white/15 text-white placeholder-zinc-500 focus:border-[#D4AF37]' : 'bg-white border border-zinc-300 text-zinc-900 focus:border-[#B89328]';

  if (!db) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${bgMain}`}>
        <CustomScrollbarStyles dark={dark} />
        <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        dark={dark} setDark={setDark} bgMain={bgMain} card={card} subText={subText} inputCls={inputCls}
        handleLogin={handleLogin} loginUser={loginUser} setLoginUser={setLoginUser}
        loginPass={loginPass} setLoginPass={setLoginPass} loginErr={loginErr}
      />
    );
  }

  const navItems = isSeller
    ? [
      { id: 'stock', label: 'Stock List', icon: Smartphone },
      { id: 'pos', label: 'Point of Sales', icon: ShoppingCart },
      { id: 'history', label: 'Riwayat & Performa', icon: History },
    ]
    : [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'master', label: 'Master Data', icon: Users },
      { id: 'stock', label: 'Stock & Inventory', icon: Smartphone },
      { id: 'pos', label: 'POS & Sales', icon: ShoppingCart },
      { id: 'purchasing', label: 'Purchasing', icon: ShoppingBag },
      { id: 'sellers', label: 'Seller Management', icon: Award },
      { id: 'finance', label: 'Finance', icon: Wallet },
      { id: 'reports', label: 'Reports', icon: FileText },
      { id: 'system', label: 'System & QC', icon: Settings },
    ];

  const posUnits = roleUnits.filter(u => u.status === 'AVAILABLE' && (!posModelFilter || u.model === posModelFilter));
  const selectedPosUnit = db.iphone_units.find(u => u.id === posUnitId);
  const canExport = isSuperAdmin || (isAdmin && perms.adminCanExport);
  const canViewQc = isSuperAdmin || (isAdmin && perms.adminCanViewQc);

  const appContextValue = {
    dark, setDark, db, setDb, user, activeTab, setActiveTab, sidebarOpen, setSidebarOpen, toast, setToast,
    coreViewTab, setCoreViewTab, stockSubTab, setStockSubTab, stockSearch, setStockSearch,
    stockSeriesFilter, setStockSeriesFilter, stockModelFilter, setStockModelFilter,
    stockCatFilter, setStockCatFilter, stockStatusFilter, setStockStatusFilter,
    stockSimFilter, setStockSimFilter, bulkIds, setBulkIds, unitModalOpen, setUnitModalOpen,
    editingUnit, setEditingUnit, detailUnit, setDetailUnit,
    posModelFilter, setPosModelFilter, posUnitId, setPosUnitId, posPrice, setPosPrice,
    posExtraCost, setPosExtraCost, posPayMethod, setPosPayMethod, posCustId, setPosCustId,
    receiptOrder, setReceiptOrder, masterSubTab, setMasterSubTab, sellerSubTab, setSellerSubTab,
    financeSubTab, setFinanceSubTab, reportType, setReportType, systemSubTab, setSystemSubTab,
    simMargin, setSimMargin, simInstallment, setSimInstallment, simCoreEnabled, setSimCoreEnabled,
    txForm, setTxForm, masterModal, setMasterModal, purchaseModal, setPurchaseModal,
    notify, updateDb, addAudit, isSuperAdmin, isAdmin, isSeller, isCoreTeam, isRegularSeller, perms,
    roleUnits, coreCounts, filteredStock, trashUnits, metrics, sellerStats, selfTests,
    navItems, posUnits, selectedPosUnit, canExport, canViewQc,
    bgMain, card, subText, inputCls,
    handlePosSubmit, handleVerifySale, handleToggleSellerGroup, handleSoftDelete, handleRestoreUnit,
    handleBulkUpdate, handleSaveMaster, handleDeleteMaster, handleSavePurchase, handleDeletePurchase,
    handleToggleInstallmentPaid, handleSaveProfitSplit,
  };

  return (
    <AppContext.Provider value={appContextValue}>
      <div className={`min-h-screen flex ${bgMain} ag-scroll`}>
        <CustomScrollbarStyles dark={dark} />
        <Sidebar navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} dark={dark} user={user} isSuperAdmin={isSuperAdmin} isAdmin={isAdmin} handleLogout={handleLogout} />
        <div className="flex-1 min-w-0 flex flex-col">
          <Topbar activeTab={activeTab} isRegularSeller={isRegularSeller} isCoreTeam={isCoreTeam} navItems={navItems} dark={dark} setDark={setDark} setSidebarOpen={setSidebarOpen} />
          <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto space-y-5">
            {activeTab === 'dashboard' && !isSeller && <DashboardPage />}
            {activeTab === 'stock' && <StockPage />}
            {activeTab === 'master' && !isSeller && <MasterDataPage />}
            {activeTab === 'pos' && <PosPage />}
            {activeTab === 'history' && isSeller && <SellerHistoryPage />}
            {activeTab === 'purchasing' && !isSeller && <PurchasingPage />}
            {activeTab === 'sellers' && !isSeller && <SellersPage />}
            {activeTab === 'finance' && !isSeller && <FinancePage />}
            {activeTab === 'reports' && !isSeller && <ReportsPage />}
            {activeTab === 'system' && !isSeller && <SystemPage />}
          </main>
        </div>
        {detailUnit && (
          <UnitDetailModal detailUnit={detailUnit} onClose={() => setDetailUnit(null)} card={card} isRegularSeller={isRegularSeller} />
        )}
        {unitModalOpen && (
          <UnitFormModal dark={dark} inputCls={inputCls} card={card} editingUnit={editingUnit} existingUnits={db.iphone_units} isSeller={isSeller}
            onClose={() => { setUnitModalOpen(false); setEditingUnit(null); }}
            onSave={(payload) => {
              if (editingUnit) {
                updateDb(p => ({ ...p, iphone_units: p.iphone_units.map(u => u.id === editingUnit.id ? { ...u, ...payload, updated_at: new Date().toISOString() } : u) }));
                notify('Unit diperbarui.');
              } else {
                const nu = { ...payload, id: 'un_' + Date.now(), is_deleted: false, status: isSeller ? 'PENDING' : 'AVAILABLE', created_at: new Date().toISOString() };
                updateDb(p => ({ ...p, iphone_units: [nu, ...p.iphone_units] }));
                notify('Unit ditambahkan.');
              }
              setUnitModalOpen(false); setEditingUnit(null);
            }}
          />
        )}
        {masterModal && (
          <MasterEntityModal dark={dark} inputCls={inputCls} card={card} type={masterModal.type} item={masterModal.item} existingUsers={db.users}
            onClose={() => setMasterModal(null)}
            onSave={async (payload) => { await handleSaveMaster(masterModal.type, payload, masterModal.item); setMasterModal(null); }}
          />
        )}
        {purchaseModal && (
          <PurchaseFormModal dark={dark} inputCls={inputCls} card={card} item={purchaseModal.item} suppliers={db.suppliers} existingPurchases={db.purchases}
            onClose={() => setPurchaseModal(null)}
            onSave={(payload) => { handleSavePurchase(payload, purchaseModal.item); setPurchaseModal(null); }}
          />
        )}
        {toast && <div className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>{toast.msg}</div>}
      </div>
    </AppContext.Provider>
  );
}
