import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Award, FileText, History, LayoutDashboard, Settings, ShoppingBag, ShoppingCart, Smartphone, Users, Wallet,
} from 'lucide-react';
import {
  DB_KEY,
  DEFAULT_PERMISSIONS, INTERNAL_CATEGORIES,
  OFFICIAL_CATEGORIES, SESSION_KEY, THEME_KEY,
} from './constants/index.js';
import { formatRp } from './lib/format.js';
import { normalizeProfitSplit } from "./lib/profitSplit.js";
import { isCoreTeamUser, isRegularSellerUser, isSimLockedStatus, requiresSimAndActivation } from './lib/unitRules.js';
import { apiService } from './services/apiService.js';
import {
  authAPI,
  auditAPI,
  unitsAPI,
  salesAPI,
  masterAPI,
  cashAPI,
  purchasesAPI,
  installmentsAPI,
  permissionsAPI,
} from "./services/api.js";
import { adaptBackendUser } from './lib/userMapper.js';
import { buildInitialDatabase } from "./data/initialDatabase.js";
import {
  unitFromBackend,
  unitToBackendPayload,
  saleFromBackend,
  cashAccountFromBackend,
  cashTransactionFromBackend,
  userFromBackend,
  userToBackendPayload,
  supplierFromBackend,
  customerFromBackend,
  purchaseFromBackend,
  getApiErrorMessage,
  settingsFromBackend,
  VISIBILITY_LABEL_TO_ENUM,
  installmentFromBackend,
  auditFromBackend,
} from "./lib/backendAdapters.js";
import { useConfirm } from './hooks/useConfirm.js';
import { AppContext } from './context/AppContext.jsx';
import CustomScrollbarStyles from './components/ui/CustomScrollbarStyles.jsx';
import LoadingSpinner from "./components/ui/LoadingSpinner.jsx";
import ErrorState from "./components/ui/ErrorState.jsx";
import ErrorBoundary from "./components/ui/ErrorBoundary.jsx";
import ConfirmDialog from './components/ui/ConfirmDialog.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Topbar from './components/layout/Topbar.jsx';
import LoginPage from './pages/LoginPage.jsx';;
import UnitDetailModal from './components/modals/UnitDetailModal.jsx';
import UnitFormModal from './components/modals/UnitFormModal.jsx';
import MasterEntityModal from './components/modals/MasterEntityModal.jsx';
import PurchaseFormModal from './components/modals/PurchaseFormModal.jsx';
import PurchaseDetailModal from './components/modals/PurchaseDetailModal.jsx';
import AppRoutes from "./routes/AppRoutes.jsx";

export default function App() {
  const [dark, setDark] = useState(() => {
    try { const s = localStorage.getItem(THEME_KEY); return s ? s === 'dark' : true; } catch { return true; }
  });
  const [db, setDb] = useState(null);
  const [user, setUser] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab =
    location.pathname.split("/")[1] ||
    (user?.role === "seller" ? "stock" : "dashboard");
  const setActiveTab = useCallback((tab) => navigate(`/${tab}`), [navigate]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState(null);
  const [dataStatus, setDataStatus] = useState("loading");
  const [dataError, setDataError] = useState("");

  const { confirm, confirmState, handleConfirm, handleCancel } = useConfirm();

  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');

  const [coreViewTab, setCoreViewTab] = useState('all');
  const [stockSubTab, setStockSubTab] = useState('list');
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

  const [posModelFilter, setPosModelFilter] = useState('');
  const [posUnitId, setPosUnitId] = useState('');
  const [posPrice, setPosPrice] = useState(0);
  const [posExtraCost, setPosExtraCost] = useState(0);
  const [posPayMethod, setPosPayMethod] = useState('BANK');
  const [posCustId, setPosCustId] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [posSubmitting, setPosSubmitting] = useState(false);
  const posLock = useRef(false);

  const [masterSubTab, setMasterSubTab] = useState('sellers');
  const [sellerSubTab, setSellerSubTab] = useState('consolidated');
  const [financeSubTab, setFinanceSubTab] = useState('overview');
  const [reportType, setReportType] = useState('sales');
  const [systemSubTab, setSystemSubTab] = useState('users');

  const [simMargin, setSimMargin] = useState(30000000);
  const [simInstallment, setSimInstallment] = useState(5700000);
  const [simCoreEnabled, setSimCoreEnabled] = useState(false);

  const [txForm, setTxForm] = useState({ type: 'IN', account_id: 'acc_bca', category: 'Operasional', amount: 0, note: '' });

  const [masterModal, setMasterModal] = useState(null);
  const [purchaseModal, setPurchaseModal] = useState(null);
  const [purchaseDetailModal, setPurchaseDetailModal] = useState(null);

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => { try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {} }, [dark]);

  useEffect(() => {
    let alive = true;
    (async () => {
      let restored = null;
      if (localStorage.getItem("access_token")) {
        try {
          restored = adaptBackendUser(await authAPI.me());
        } catch (err) {
          if (!err?.response) setLoginErr("Tidak dapat terhubung ke server.");
        }
      }
      if (!alive) return;
      const initial = buildInitialDatabase();
      try {
        localStorage.removeItem(DB_KEY);
        localStorage.removeItem(SESSION_KEY);
      } catch {}
      setDb(initial);
      if (restored) {
        setUser(restored);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const updateDb = useCallback((updater) => {
    setDb(prev => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return next;
    });
  }, []);

  const isSuperAdmin = user?.role === 'super_admin';
  const isAdmin = user?.role === 'admin';
  const isSeller = user?.role === 'seller';
  const isCoreTeam = isCoreTeamUser(user);
  const isRegularSeller = isRegularSellerUser(user);
  const perms = db?.permissions || DEFAULT_PERMISSIONS;

  const loadBackendData = useCallback(async (role) => {
    const elevated = role === 'super_admin' || role === 'admin';
    const [
      unitsRes,
      salesRes,
      usersRes,
      suppliersRes,
      customersRes,
      purchasesRes,
      accountsRes,
      txRes,
      settingsRes,
      installmentsRes,
      auditRes,
      permissionsRes,
    ] = await Promise.all([
      unitsAPI.getAll({
        limit: 100,
        ...(elevated ? { includeDeleted: true } : {}),
      }),
      salesAPI.getAll({ limit: 100 }),
      elevated
        ? masterAPI.users.getAll().catch(() => null)
        : Promise.resolve(null),
      elevated
        ? masterAPI.suppliers.getAll().catch(() => null)
        : Promise.resolve(null),
      masterAPI.customers.getAll().catch(() => null),
      elevated
        ? purchasesAPI.getAll({ limit: 100 }).catch(() => null)
        : Promise.resolve(null),
      elevated
        ? cashAPI.getAccounts().catch(() => null)
        : Promise.resolve(null),
      elevated
        ? cashAPI.getTransactions({ limit: 100 }).catch(() => null)
        : Promise.resolve(null),
      elevated
        ? masterAPI.settings.get().catch(() => null)
        : Promise.resolve(null),
      elevated
        ? installmentsAPI.getAll().catch(() => null)
        : Promise.resolve(null),
      elevated ? auditAPI.getAll().catch(() => null) : Promise.resolve(null),
      elevated ? Promise.resolve(null) : permissionsAPI.get().catch(() => null),
    ]);
    const units = (unitsRes.items || []).map(unitFromBackend);
    const sales = (salesRes.items || []).map(saleFromBackend);
    const users = Array.isArray(usersRes) ? usersRes.map(userFromBackend) : null;
    const suppliers = Array.isArray(suppliersRes) ? suppliersRes.map(supplierFromBackend) : null;
    const customers = Array.isArray(customersRes) ? customersRes.map(customerFromBackend) : null;
    const purchases = purchasesRes && Array.isArray(purchasesRes.items)
      ? purchasesRes.items.map(purchaseFromBackend)
      : null;
    const accounts = Array.isArray(accountsRes) ? accountsRes.map(cashAccountFromBackend) : null;
    const transactions = txRes && Array.isArray(txRes.items)
      ? txRes.items.map(cashTransactionFromBackend)
      : null;
    updateDb((prev) => ({
      ...prev,
      iphone_units: units,
      sales,
      ...(users ? { users } : {}),
      ...(suppliers ? { suppliers } : {}),
      ...(customers ? { customers, _backend_customers: true } : {}),
      ...(purchases ? { purchases } : {}),
      ...(accounts ? { cash_accounts: accounts } : {}),
      ...(transactions ? { cash_transactions: transactions } : {}),
      ...(Array.isArray(installmentsRes)
        ? { installments: installmentsRes.map(installmentFromBackend) }
        : {}),
      ...(Array.isArray(auditRes)
        ? { audit_logs: auditRes.map(auditFromBackend) }
        : {}),
      ...(permissionsRes
        ? { permissions: { ...prev.permissions, ...permissionsRes } }
        : {}),
      ...(settingsRes
        ? {
            settings: settingsFromBackend(settingsRes),
            permissions: settingsRes.permissions,
          }
        : {}),
    }));
  }, [updateDb]);

 const userId = user?.id;
 const userRole = user?.role;

 const fetchInitialData = useCallback(async () => {
   if (!userId) return;
   setDataStatus("loading");
   try {
     await loadBackendData(userRole);
     if (userRole === "seller")
       updateDb((prev) => ({ ...prev, users: [user] }));
     setDataStatus("ready");
   } catch (err) {
     console.error(err);
     setDataError(getApiErrorMessage(err, "Gagal memuat data."));
     setDataStatus("error");
   }
 }, [userId, userRole, user, loadBackendData, updateDb]);

 useEffect(() => {
   fetchInitialData();
 }, [fetchInitialData]);

 const addAudit = useCallback(async () => {
   if (user?.role !== "super_admin" && user?.role !== "admin") return;
   const logs = await auditAPI.getAll().catch(() => null);
   if (Array.isArray(logs))
     updateDb((prev) => ({ ...prev, audit_logs: logs.map(auditFromBackend) }));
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
    if (
      isRegularSeller &&
      perms.regularOfficialOnly &&
      INTERNAL_CATEGORIES.includes(stockCatFilter)
    )
      setStockCatFilter("ALL");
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
    const sellerGroupOf = (sale) => (
      db.users.find(u => u.id === sale.seller_id)
      || db.users.find(u => u.name === sale.seller_name)
    )?.seller_group;
    const coreMargin = verifiedSales.filter(s => sellerGroupOf(s) === 'Core Team').reduce((s, x) => s + x.toko_margin, 0);
    const regMargin = verifiedSales.filter(s => sellerGroupOf(s) === 'Regular Seller').reduce((s, x) => s + x.toko_margin, 0);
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
      const my = db.sales.filter(s => s.status === 'VERIFIED' && (s.seller_id === u.id || s.seller_name === u.name));
      const margin = my.reduce((s, x) => s + (Number(x.toko_margin) || 0), 0);
      const spread = my.reduce((s, x) => s + (Number(x.seller_spread) || 0), 0);
      return { ...u, unitCount: my.length, margin, spread, pct: u.target_margin > 0 ? Math.round((margin / u.target_margin) * 100) : 0 };
    }).sort((a, b) => b.margin - a.margin);
  }, [db]);

  const handleLogin = async (e) => {
    e.preventDefault(); setLoginErr('');
    if (!db) return;
    try {
      const { user: backendUser } = await authAPI.login(loginUser.trim(), loginPass);
      const mapped = adaptBackendUser(backendUser);
      if (!mapped) return setLoginErr('Gagal memetakan user.');
      setUser(mapped);
      setActiveTab(mapped.role === 'seller' ? 'stock' : 'dashboard');
      notify(`Selamat datang, ${mapped.name}!`);
    } catch (err) {
      const status = err?.response?.status;
      const errorBody = err?.response?.data?.error;
      const msg = errorBody?.message;
      const details = errorBody?.details;
      if (status === 401) {
        setLoginErr('Username atau password salah.');
      } else if (status === 403) {
        setLoginErr(
          Array.isArray(details) ? details.join(', ') : msg || 'Akun dinonaktifkan atau tidak punya akses.',
        );
      } else if (!err?.response) {
        setLoginErr('Tidak dapat terhubung ke server. Pastikan backend berjalan.');
      } else {
        setLoginErr(
          Array.isArray(details) ? details.join(', ') : msg || 'Login gagal.',
        );
      }
    }
  };

  const handleLogout = async () => {
    setDataStatus("loading");
    try {
      await authAPI.logout();
      navigate("/", { replace: true });
    } catch {}
    setDb(buildInitialDatabase());
    setUser(null);
  };

  const handlePosSubmit = async (e) => {
    e.preventDefault();
    if (posLock.current || posSubmitting) return;

    const rawUnit = db.iphone_units.find((u) => u.id === posUnitId);
    const check = apiService.assertCanSellUnit(user, rawUnit, perms);
    if (!check.ok) return notify(check.error, "error");

    const price = Number(posPrice || 0);
    if (price <= 0) return notify("Harga jual harus lebih dari 0.", "error");
    if (isSeller && price < rawUnit.minimum_price) {
      return notify(
        `Harga di bawah minimum (${formatRp(rawUnit.minimum_price)}).`,
        "error",
      );
    }

    const customer =
      db.customers.find((c) => c.id === posCustId)?.name || "Customer Umum";
    const ok = await confirm({
      title: "Konfirmasi Penjualan",
      message: `Proses penjualan ini?\n\n${rawUnit.model}\nIMEI: ${rawUnit.imei_1}\nHarga: ${formatRp(price)}\nCustomer: ${customer}\nMetode: ${posPayMethod}`,
      confirmLabel: "Proses",
    });
    if (!ok) return;

    posLock.current = true;
    setPosSubmitting(true);
    try {
      const sale = await salesAPI.create({
        unit_id: rawUnit.id,
        actual_selling_price: price,
        extra_cost: Number(posExtraCost || 0),
        payment_method: posPayMethod,
        customer_id: db._backend_customers && posCustId ? posCustId : undefined,
      });
      const saleObj = saleFromBackend(sale);
      setReceiptOrder(saleObj);
      setPosModelFilter("");
      setPosUnitId("");
      setPosPrice(0);
      setPosExtraCost(0);
      setPosCustId("");
      setPosPayMethod("BANK");
      addAudit(
        "POS_SALE",
        `${saleObj.invoice} ${saleObj.model} (${saleObj.status})`,
      );
      notify(
        isSeller
          ? `Transaksi ${saleObj.invoice} diajukan (PENDING).`
          : `Transaksi ${saleObj.invoice} selesai!`,
      );
      try {
        await loadBackendData(user.role);
      } catch (err) {
        console.error("Gagal refresh data:", err);
        notify(
          "Transaksi tersimpan, tapi data gagal dimuat ulang. Refresh halaman.",
          "error",
        );
      }
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal membuat transaksi."), "error");
    } finally {
      posLock.current = false;
      setPosSubmitting(false);
    }
  };

  const handleVerifySale = async (sale) => {
    if (!isSuperAdmin || !sale) return;
    const ok = await confirm({
      title: "Verifikasi Penjualan",
      message: `Verifikasi transaksi ${sale.invoice}? Penjualan akan masuk ke kas dan tidak bisa dibatalkan.`,
      confirmLabel: "Verifikasi",
    });
    if (!ok) return;
    try {
      await salesAPI.verify(sale.id);
      await loadBackendData(user.role);
      addAudit('VERIFY_SALE', `${sale.invoice} diverifikasi`);
      notify(`${sale.invoice} terverifikasi & masuk Kas!`);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal verifikasi sale.'), 'error');
    }
  };

  const handleCancelSale = async (sale) => {
    if (!isSuperAdmin || !sale) return;
    const reason = await confirm({
      title: `Batalkan ${sale.invoice}`,
      message: "Masukkan alasan pembatalan transaksi ini.",
      confirmLabel: "Batalkan Transaksi",
      variant: "danger",
      input: { label: "Alasan", placeholder: "Alasan pembatalan", required: true },
    });
    if (!reason) return;
    try {
      await salesAPI.cancel(sale.id, String(reason).trim());
      await loadBackendData(user.role);
      notify(`${sale.invoice} dibatalkan.`);
    } catch (err) {
      notify(
        getApiErrorMessage(err, "Gagal membatalkan transaksi."),
        "error",
      );
    }
  };

  const handleCreateCashTx = async (e) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const amount = Number(txForm.amount || 0);
    if (amount <= 0) return notify('Nominal harus lebih dari 0.', 'error');
    try {
      await cashAPI.createTransaction({
        date: new Date().toISOString(),
        type: txForm.type,
        category: txForm.category || "Operasional",
        account_id:
          db.cash_accounts.find((a) => a.id === txForm.account_id)?.id ??
          db.cash_accounts[0]?.id,
        amount,
        note: txForm.note || undefined,
      });
      await loadBackendData(user.role);
      setTxForm({ type: 'IN', account_id: 'acc_bca', category: 'Operasional', amount: 0, note: '' });
      notify('Kas diperbarui.');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menyimpan transaksi kas.'), 'error');
    }
  };

  const handleToggleSellerGroup = async (userId) => {
    if (!isSuperAdmin) return;
    const targetUser = db.users.find(u => u.id === userId);
    if (!targetUser) return;
    const newGroup = targetUser.seller_group === 'Core Team' ? 'Regular Seller' : 'Core Team';
    const ok = await confirm({
      title: "Ubah Grup Seller",
      message: `Ubah grup ${targetUser.name} dari ${targetUser.seller_group} menjadi ${newGroup}? Akses katalog akan berubah.`,
      confirmLabel: "Ubah Grup",
    });
    if (!ok) return;
    const newGroupEnum = newGroup === 'Core Team' ? 'CORE_TEAM' : 'REGULAR_SELLER';
    try {
      await masterAPI.users.toggleSellerGroup(userId, newGroupEnum);
      await loadBackendData(user.role);
      addAudit('CHANGE_SELLER_GROUP', `Ubah grup seller ${userId}`);
      notify('Grup seller diubah! Akses katalog langsung diperbarui.');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal mengubah grup seller.'), 'error');
    }
  };

  const handleToggleSellerActive = async (userId) => {
    if (!isSuperAdmin) return;
    const targetUser = db.users.find((u) => u.id === userId);
    if (!targetUser) return;
    const active = !targetUser.active;
    if (!active) {
      const ok = await confirm({
        title: "Nonaktifkan Akun",
        message: `Nonaktifkan akun ${targetUser.name}? User tidak akan bisa login.`,
        confirmLabel: "Nonaktifkan",
        variant: "danger",
      });
      if (!ok) return;
    }
    try {
      await masterAPI.users.update(userId, { active });
      await loadBackendData(user.role);
      addAudit(
        "CHANGE_SELLER_STATUS",
        `${active ? "Aktifkan" : "Nonaktifkan"} seller ${userId}`,
      );
      notify(active ? "Akun diaktifkan." : "Akun dinonaktifkan.");
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal mengubah status akun."), "error");
    }
  };

  const handleSaveUnit = async (payload) => {
    try {
      if (editingUnit) {
        const updated = await unitsAPI.update(editingUnit.id, unitToBackendPayload(payload));
        const mapped = unitFromBackend(updated);
        updateDb(p => ({ ...p, iphone_units: p.iphone_units.map(u => u.id === mapped.id ? { ...u, ...mapped } : u) }));
        addAudit('UPDATE_UNIT', `${mapped.model} (${mapped.imei_1})`);
        notify('Unit diperbarui.');
      } else {
        const created = await unitsAPI.create(unitToBackendPayload(payload));
        const mapped = unitFromBackend(created);
        updateDb(p => ({ ...p, iphone_units: [mapped, ...p.iphone_units] }));
        addAudit('CREATE_UNIT', `${mapped.model} (${mapped.imei_1})`);
        notify('Unit ditambahkan.');
      }
      setUnitModalOpen(false);
      setEditingUnit(null);
      return true;
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menyimpan unit.'), 'error');
      throw err;
    }
  };

  const handleSoftDelete = async (unit) => {
    if (!isSuperAdmin) return;
    const ok = await confirm({
      title: "Pindahkan ke Trash",
      message: `Pindahkan ${unit.model} (${unit.imei_1}) ke Trash? Unit dapat dipulihkan nanti.`,
      confirmLabel: "Pindahkan",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await unitsAPI.delete(unit.id);
      updateDb(prev => ({ ...prev, iphone_units: prev.iphone_units.map(u => u.id === unit.id ? { ...u, is_deleted: true } : u) }));
      addAudit('SOFT_DELETE', `Pindah ke Trash: ${unit.model} (${unit.imei_1})`);
      notify(`${unit.model} dipindahkan ke Trash.`);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menghapus unit.'), 'error');
    }
  };

  const handleRestoreUnit = async (unit) => {
    if (!isSuperAdmin) return;
    const ok = await confirm({
      title: "Pulihkan Unit",
      message: `Pulihkan ${unit.model} dari Trash? Unit akan kembali ke daftar stock.`,
      confirmLabel: "Pulihkan",
    });
    if (!ok) return;
    try {
      await unitsAPI.restore(unit.id);
      updateDb(prev => ({ ...prev, iphone_units: prev.iphone_units.map(u => u.id === unit.id ? { ...u, is_deleted: false } : u) }));
      addAudit('RESTORE_UNIT', `Restore dari Trash: ${unit.model}`);
      notify(`${unit.model} dipulihkan.`);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal restore unit.'), 'error');
    }
  };

  const handleBulkUpdate = async (field, val) => {
    if (!isSuperAdmin || bulkIds.length === 0) return;
    const data = {};
    if (field === 'status') data.status = val;
    else if (field === 'visibility') data.visibility = VISIBILITY_LABEL_TO_ENUM[val] ?? val;
    else if (field === 'location') data.location = val;
    else {
      notify('Field bulk tidak didukung.', 'error');
      return;
    }
    const count = bulkIds.length;
    const ok = await confirm({
      title: "Bulk Update",
      message: `Ubah ${field} menjadi "${val}" untuk ${count} unit terpilih?`,
      confirmLabel: "Ubah Semua",
    });
    if (!ok) return;
    try {
      await unitsAPI.bulkUpdate(bulkIds, data);
      await loadBackendData(user.role);
      addAudit('BULK_EDIT', `${count} unit → ${field}=${val}`);
      setBulkIds([]);
      notify(`${count} unit berhasil diperbarui.`);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal bulk update.'), 'error');
    }
  };

  const handleFinishWarranty = async (unit) => {
    if (!isSuperAdmin) return;
    const ok = await confirm({
      title: "Selesaikan Garansi",
      message: `Tandai ${unit.model} sebagai SOLD? Unit akan keluar dari daftar garansi.`,
      confirmLabel: "Tandai SOLD",
    });
    if (!ok) return;
    try {
      await unitsAPI.bulkUpdate([unit.id], { status: "SOLD" });
      await loadBackendData(user.role);
      notify(`${unit.model} ditandai SOLD.`);
    } catch (err) {
      notify(
        getApiErrorMessage(err, "Gagal menyelesaikan garansi."),
        "error",
      );
    }
  };

  const handleSaveMaster = async (type, payload, item) => {
    if (!isSuperAdmin) return false;
    try {
      if (type === 'seller') {
        const data = userToBackendPayload({
          username: String(payload.username || '').trim(),
          name: String(payload.name || '').trim(),
          role: 'seller',
          seller_group: payload.seller_group || 'Regular Seller',
          target_margin: Number(payload.target_margin) || 0,
          password: payload.password ? String(payload.password) : undefined,
          active: true,
        });
        if (item) {
          await masterAPI.users.update(item.id, data);
          addAudit('UPDATE_SELLER', `${data.name} (@${data.username})`);
          notify('Data seller diperbarui.');
        } else {
          if (!data.password || data.password.length < 8) {
            notify('Password minimal 8 karakter.', 'error');
            return false;
          }
          await masterAPI.users.create(data);
          addAudit('CREATE_SELLER', `${data.name} (@${data.username})`);
          notify('Seller baru ditambahkan.');
        }
        await loadBackendData(user.role);
        return true;
      }
      if (type === 'supplier') {
        const data = {
          name: String(payload.name || '').trim(),
          phone: String(payload.phone || '').trim() || undefined,
          address: String(payload.address || '').trim() || undefined,
          status: payload.status || 'ACTIVE',
          note: String(payload.note || '').trim() || undefined,
        };
        if (item) {
          await masterAPI.suppliers.update(item.id, data);
          addAudit('UPDATE_SUPPLIER', data.name);
          notify('Data supplier diperbarui.');
        } else {
          await masterAPI.suppliers.create(data);
          addAudit('CREATE_SUPPLIER', data.name);
          notify('Supplier baru ditambahkan.');
        }
        await loadBackendData(user.role);
        return true;
      }
      if (type === 'customer') {
        const data = {
          name: String(payload.name || '').trim(),
          phone: String(payload.phone || '').trim() || undefined,
          address: String(payload.address || '').trim() || undefined,
        };
        if (item) {
          await masterAPI.customers.update(item.id, data);
          addAudit('UPDATE_CUSTOMER', data.name);
          notify('Data customer diperbarui.');
        } else {
          await masterAPI.customers.create(data);
          addAudit('CREATE_CUSTOMER', data.name);
          notify('Customer baru ditambahkan.');
        }
        await loadBackendData(user.role);
        return true;
      }
    } catch (err) {
      notify(getApiErrorMessage(err, `Gagal menyimpan ${type}.`), 'error');
      return false;
    }
  };

  const handleDeleteMaster = async (type, item) => {
    if (!isSuperAdmin || !item) return;
    const label = item.name;
    const ok = await confirm({
      title: `Hapus ${type}`,
      message: `Hapus ${type} "${label}"? Data akan dihapus permanen.`,
      confirmLabel: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      if (type === 'seller') {
        await masterAPI.users.delete(item.id);
        addAudit('DELETE_SELLER', `${item.name} (@${item.username})`);
        notify('Seller dihapus.');
      } else if (type === 'supplier') {
        await masterAPI.suppliers.delete(item.id);
        addAudit('DELETE_SUPPLIER', item.name);
        notify('Supplier dihapus.');
      } else if (type === 'customer') {
        await masterAPI.customers.delete(item.id);
        addAudit('DELETE_CUSTOMER', item.name);
        notify('Customer dihapus.');
      }
      await loadBackendData(user.role);
    } catch (err) {
      notify(getApiErrorMessage(err, `Gagal menghapus ${type}.`), 'error');
    }
  };

  const handleSavePurchase = async (payload, item) => {
    if (isSeller) return false;
    try {
      const data = {
        supplier_id: payload.supplier_id,
        date: payload.date,
        note: payload.note || undefined,
      };
      if (item) {
        await purchasesAPI.update(item.id, { note: data.note });
        addAudit('UPDATE_PURCHASE', `${item.code}`);
        notify('Purchase order diperbarui.');
      } else {
        const created = await purchasesAPI.create(data);
        addAudit('CREATE_PURCHASE', `${created.code}`);
        notify('Purchase order ditambahkan.');
      }
      await loadBackendData(user.role);
      return true;
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menyimpan purchase order.'), 'error');
      return false;
    }
  };

  const handleDeletePurchase = async (purchase) => {
    if (isSeller || !purchase) return;
    const ok = await confirm({
      title: "Hapus Purchase Order",
      message: `Hapus PO "${purchase.code}"? Data akan dihapus permanen.`,
      confirmLabel: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await purchasesAPI.delete(purchase.id);
      addAudit('DELETE_PURCHASE', `${purchase.code}`);
      notify(`${purchase.code} dihapus.`);
      await loadBackendData(user.role);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menghapus purchase order.'), 'error');
    }
  };

 const handleToggleInstallmentPaid = async (inst) => {
   if (!isSuperAdmin || !inst) return;
   const markPaid = inst.status !== "Sudah dibayar";
   const ok = await confirm({
     title: markPaid ? "Tandai Sudah Dibayar" : "Tandai Belum Dibayar",
     message: `${markPaid ? "Tandai cicilan" : "Kembalikan status cicilan"} ke-${inst.month} (${formatRp(inst.amount)})?`,
     confirmLabel: markPaid ? "Sudah Dibayar" : "Belum Dibayar",
   });
   if (!ok) return;
   try {
     const updated = installmentFromBackend(
       await installmentsAPI.setPaid(inst.month, markPaid),
     );
     updateDb((prev) => ({
       ...prev,
       installments: prev.installments.map((i) =>
         i.month === updated.month ? updated : i,
       ),
     }));
     addAudit(
       markPaid ? "INSTALLMENT_PAID" : "INSTALLMENT_UNPAID",
       `Cicilan ke-${inst.month} ${formatRp(inst.amount)}`,
     );
     notify(
       markPaid
         ? `Cicilan ke-${inst.month} ditandai sudah dibayar.`
         : `Status cicilan ke-${inst.month} dikembalikan ke belum dibayar.`,
     );
   } catch (err) {
     notify(getApiErrorMessage(err, "Gagal mengubah status cicilan."), "error");
   }
 };

  const handleSaveProfitSplit = async (split) => {
    if (!isSuperAdmin) return;
    const clean = normalizeProfitSplit(split);
    try {
      const res = await masterAPI.settings.update({ profitSplit: clean });
      updateDb((prev) => ({ ...prev, settings: settingsFromBackend(res) }));
      addAudit(
        "PROFIT_SPLIT_UPDATE",
        `Founder ${clean.founder}% | Investor ${clean.investor}% | Core Team ${clean.coreTeam}% | Kas ${clean.companyCash}%`,
      );
      notify("Pengaturan bagi hasil diperbarui.");
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal menyimpan bagi hasil."), "error");
    }
  };

  const handleSavePermission = async (key, value) => {
    if (!isSuperAdmin) return;
    try {
      const res = await masterAPI.settings.update({
        permissions: { ...db.permissions, [key]: value },
      });
      updateDb((prev) => ({ ...prev, permissions: res.permissions }));
      notify("Izin diperbarui.");
    } catch (err) {
      notify(getApiErrorMessage(err, "Gagal menyimpan izin."), "error");
    }
  };

const bgMain = dark
  ? "bg-[#0C0C0D] text-zinc-100"
  : "bg-[#F7F7F6] text-zinc-900";
const card = dark
  ? "bg-[#131314] border border-white/[0.07]"
  : "bg-white border border-zinc-200";
const subText = dark ? "text-zinc-400" : "text-zinc-500";
const inputCls = dark
  ? "bg-white/[0.03] border border-white/10 text-white placeholder-zinc-500 focus:border-[#C9A646]"
  : "bg-white border border-zinc-300 text-zinc-900 focus:border-[#9A7B1F]";
  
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
    txForm, setTxForm, masterModal, setMasterModal, purchaseModal, setPurchaseModal, purchaseDetailModal, setPurchaseDetailModal,
    notify, updateDb, addAudit, isSuperAdmin, isAdmin, isSeller, isCoreTeam, isRegularSeller, perms,
    roleUnits, coreCounts, filteredStock, trashUnits, metrics, sellerStats,
    navItems, posUnits, selectedPosUnit, canExport, canViewQc,
    bgMain, card, subText, inputCls, handleSavePermission, posSubmitting, handleFinishWarranty, handleCancelSale,
    handlePosSubmit, handleVerifySale, handleToggleSellerGroup, handleToggleSellerActive, handleSoftDelete, handleRestoreUnit,
    handleBulkUpdate, handleSaveUnit, handleSaveMaster, handleDeleteMaster, handleSavePurchase, handleDeletePurchase,
    handleToggleInstallmentPaid, handleSaveProfitSplit, handleCreateCashTx,
  };

  return (
    <AppContext.Provider value={appContextValue}>
      <div className={`min-h-screen flex ${bgMain} ag-scroll`}>
        <CustomScrollbarStyles dark={dark} />
        <Sidebar
          navItems={navItems}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          sidebarOpen={sidebarOpen}
          collapsed={collapsed}
          setSidebarOpen={setSidebarOpen}
          dark={dark}
          user={user}
          isSuperAdmin={isSuperAdmin}
          isAdmin={isAdmin}
          handleLogout={handleLogout}
        />
        <div className="flex-1 min-w-0 flex flex-col">
          <Topbar
            activeTab={activeTab}
            isRegularSeller={isRegularSeller}
            isCoreTeam={isCoreTeam}
            navItems={navItems}
            dark={dark}
            setDark={setDark}
            setSidebarOpen={setSidebarOpen}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
          />
          <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto space-y-5">
            {dataStatus === "loading" && <LoadingSpinner />}
            {dataStatus === "error" && (
              <ErrorState message={dataError} onRetry={fetchInitialData} />
            )}
            {dataStatus === "ready" && (
              <ErrorBoundary key={activeTab}>
                <AppRoutes isSeller={isSeller} />
              </ErrorBoundary>
            )}
          </main>
        </div>
        {detailUnit && (
          <UnitDetailModal
            detailUnit={detailUnit}
            onClose={() => setDetailUnit(null)}
            card={card}
            isRegularSeller={isRegularSeller}
          />
        )}
        {unitModalOpen && (
          <UnitFormModal
            dark={dark}
            inputCls={inputCls}
            card={card}
            editingUnit={editingUnit}
            existingUnits={db.iphone_units}
            isSeller={isSeller}
            onClose={() => {
              setUnitModalOpen(false);
              setEditingUnit(null);
            }}
            onSave={handleSaveUnit}
          />
        )}
        {masterModal && (
          <MasterEntityModal
            dark={dark}
            inputCls={inputCls}
            card={card}
            type={masterModal.type}
            item={masterModal.item}
            existingUsers={db.users}
            onClose={() => setMasterModal(null)}
            onSave={async (payload) => {
              const success = await handleSaveMaster(
                masterModal.type,
                payload,
                masterModal.item,
              );
              if (success) setMasterModal(null);
            }}
          />
        )}
        {purchaseModal && (
          <PurchaseFormModal
            dark={dark}
            inputCls={inputCls}
            card={card}
            item={purchaseModal.item}
            suppliers={db.suppliers}
            existingPurchases={db.purchases}
            onClose={() => setPurchaseModal(null)}
            onSave={async (payload) => {
              const success = await handleSavePurchase(payload, purchaseModal.item);
              if (success) setPurchaseModal(null);
            }}
          />
        )}
        {purchaseDetailModal && (
          <PurchaseDetailModal
            purchase={purchaseDetailModal.purchase}
            onClose={() => setPurchaseDetailModal(null)}
            onRefresh={() => loadBackendData(user.role)}
          />
        )}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl ${toast.type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}
          >
            {toast.msg}
          </div>
        )}
        <ConfirmDialog
          open={confirmState.open}
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          cancelLabel={confirmState.cancelLabel}
          variant={confirmState.variant}
          input={confirmState.input}
          initialValue={confirmState.initialValue}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          dark={dark}
        />
      </div>
    </AppContext.Provider>
  );
}
