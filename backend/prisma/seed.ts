import {
  CashAccountType,
  CashTransactionType,
  InstallmentStatus,
  PaymentMethod,
  PrismaClient,
  PurchaseStatus,
  SaleStatus,
  SellerGroup,
  SimStatus,
  SupplierStatus,
  UnitCategory,
  UnitStatus,
  UnitVisibility,
  UserRole,
} from "@prisma/client";
import * as argon2 from "argon2";
import { makeValidImei } from "../src/common/utils/imei";

/**
 * Full demo seed (Tahap 3): AppSetting, 14 users, 2 suppliers, 5 customers,
 * 2 purchases, 20 phone units (12 sold, 8 active), 12 verified sales,
 * 3 cash accounts, 6 cash transactions, 24 installments.
 *
 * Reconciliation targets (matches frontend self-test):
 *  - Total equity (opCash + activeStockModal + resCash) = Rp130.000.000
 *  - Margin (revenue - HPP) = Rp30.000.000
 *    - Core Team margin = Rp16.000.000
 *    - Regular Seller margin = Rp14.000.000
 *  - HPP (sold units capital_cost) = Rp61.000.000
 *  - Revenue (sold units official_setor) = Rp91.000.000
 *  - Active stock modal = Rp44.000.000
 *  - Operational cash (BCA + Cash) = Rp61.000.000
 *  - Reserve = Rp25.000.000
 *
 * CRITICAL BUSINESS RULES:
 *  - ALL 8 Regular Sellers sold STRICTLY iBox or Bea Cukai (never Inter/WiFi).
 *  - Core Team sellers (alvin, melani, bagas, dipo) sold 1 iBox, 1 Bea Cukai, 1 Inter, 1 WiFi.
 *  - Cash accounts strictly BANK & CASH (zero QRIS, zero E-Wallet).
 *
 * Passwords: env SEED_SUPERADMIN_PASSWORD, SEED_ADMIN_PASSWORD, SEED_SELLER_PASSWORD
 * (fallback demo values used outside production). ROTATE after first login.
 */

const prisma = new PrismaClient();

const BASE_DATE = new Date("2026-12-25T09:00:00.000Z");
const daysAgo = (d: number) => new Date(BASE_DATE.getTime() - d * 86_400_000);
const addDays = (baseIso: string, days: number) =>
  new Date(new Date(baseIso).getTime() + days * 86_400_000);

interface SeedUser {
  username: string;
  name: string;
  role: UserRole;
  sellerGroup: SellerGroup | null;
  targetMargin: bigint;
}

const USERS: SeedUser[] = [
  {
    username: "superadmin",
    name: "Owner / Super Admin",
    role: UserRole.SUPER_ADMIN,
    sellerGroup: null,
    targetMargin: 0n,
  },
  {
    username: "admin",
    name: "Admin Monitor",
    role: UserRole.ADMIN,
    sellerGroup: null,
    targetMargin: 0n,
  },
  {
    username: "alvin",
    name: "Alvin",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.CORE_TEAM,
    targetMargin: 8_000_000n,
  },
  {
    username: "melani",
    name: "Melani",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.CORE_TEAM,
    targetMargin: 4_000_000n,
  },
  {
    username: "bagas",
    name: "Bagas",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.CORE_TEAM,
    targetMargin: 3_000_000n,
  },
  {
    username: "dipo",
    name: "Dipo",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.CORE_TEAM,
    targetMargin: 1_000_000n,
  },
  {
    username: "raka",
    name: "Raka",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "nanda",
    name: "Nanda",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "fajar",
    name: "Fajar",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "rizky",
    name: "Rizky",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "sinta",
    name: "Sinta",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "dimas",
    name: "Dimas",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "putri",
    name: "Putri",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
  {
    username: "yoga",
    name: "Yoga",
    role: UserRole.SELLER,
    sellerGroup: SellerGroup.REGULAR_SELLER,
    targetMargin: 1_750_000n,
  },
];

function passwordFor(seedUser: SeedUser): string {
  if (seedUser.role === UserRole.SUPER_ADMIN) {
    return process.env.SEED_SUPERADMIN_PASSWORD ?? "Agcell2026!";
  }
  if (seedUser.role === UserRole.ADMIN) {
    return process.env.SEED_ADMIN_PASSWORD ?? "Admin2026!";
  }
  return process.env.SEED_SELLER_PASSWORD ?? "Seller2026!";
}

const SIM_LOCKED = SimStatus.LOCKED;
const SIM_UNLOCKED = SimStatus.UNLOCKED;
const INDONESIAN_OPERATORS = [
  "Telkomsel",
  "by.U",
  "Indosat / IM3",
  "Tri (3)",
  "XL",
  "AXIS",
  "Smartfren",
];

interface SoldSpec {
  id: string;
  series: string;
  model: string;
  color: string;
  storage: string;
  cat: UnitCategory;
  reg: string;
  regStatus?: string;
  sim?: SimStatus;
  act?: string;
  conn?: string[];
  modal: number;
  setor: number;
  actual: number;
  seller: string;
  sellerName: string;
  cust: string;
  status: UnitStatus;
  d: number;
  imei14: string;
  cond: string;
  bh: number;
}

interface ActiveSpec {
  id: string;
  batch: string;
  series: string;
  model: string;
  color: string;
  storage: string;
  cat: UnitCategory;
  reg: string;
  regStatus?: string;
  sim?: SimStatus;
  locked_carrier?: string;
  carrier_setting_status?: string;
  carrier_notes?: string;
  uses_rsim?: string;
  act?: string;
  conn?: string[];
  modal: number;
  setor: number;
  post: number;
  minP: number;
  imei14: string;
  cond: string;
  bh: number;
  status: UnitStatus;
  vis: UnitVisibility;
}

const SOLD_SPECS: SoldSpec[] = [
  {
    id: "u_s1",
    series: "iPhone 15",
    model: "iPhone 15 Pro Max",
    color: "Natural Titanium",
    storage: "256GB",
    cat: UnitCategory.IBOX,
    reg: "PA/A",
    modal: 8_000_000,
    setor: 16_000_000,
    actual: 16_500_000,
    seller: "alvin",
    sellerName: "Alvin",
    cust: "c_1",
    status: UnitStatus.GARANSI,
    d: 4,
    imei14: "35693803564380",
    cond: "Like New (99%)",
    bh: 94,
  },
  {
    id: "u_s2",
    series: "iPhone 15",
    model: "iPhone 15 Pro",
    color: "Blue Titanium",
    storage: "128GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "LL/A",
    regStatus: "RESMI BEACUKAI",
    modal: 6_000_000,
    setor: 10_000_000,
    actual: 10_400_000,
    seller: "melani",
    sellerName: "Melani",
    cust: "c_2",
    status: UnitStatus.GARANSI,
    d: 9,
    imei14: "35482910473621",
    cond: "Like New (99%)",
    bh: 92,
  },
  {
    id: "u_s3",
    series: "iPhone 14",
    model: "iPhone 14 Pro",
    color: "Deep Purple",
    storage: "256GB",
    cat: UnitCategory.INTER,
    reg: "LL/A",
    sim: SIM_UNLOCKED,
    act: "Sudah Aktivasi",
    conn: ["ALL OPERATOR", ...INDONESIAN_OPERATORS],
    modal: 6_000_000,
    setor: 9_000_000,
    actual: 9_350_000,
    seller: "bagas",
    sellerName: "Bagas",
    cust: "c_3",
    status: UnitStatus.SOLD,
    d: 38,
    imei14: "35827364519283",
    cond: "Mulus (95-98%)",
    bh: 89,
  },
  {
    id: "u_s4",
    series: "iPhone 13",
    model: "iPhone 13",
    color: "Midnight",
    storage: "128GB",
    cat: UnitCategory.WIFI_ONLY,
    reg: "LL/A",
    modal: 5_000_000,
    setor: 6_000_000,
    actual: 6_300_000,
    seller: "dipo",
    sellerName: "Dipo",
    cust: "c_4",
    status: UnitStatus.SOLD,
    d: 42,
    imei14: "35291827364510",
    cond: "Mulus (95-98%)",
    bh: 86,
  },
  {
    id: "u_s5",
    series: "iPhone 13",
    model: "iPhone 13 Pro",
    color: "Sierra Blue",
    storage: "256GB",
    cat: UnitCategory.IBOX,
    reg: "PA/A",
    modal: 5_000_000,
    setor: 6_750_000,
    actual: 7_100_000,
    seller: "raka",
    sellerName: "Raka",
    cust: "c_5",
    status: UnitStatus.SOLD,
    d: 34,
    imei14: "35918273645019",
    cond: "Mulus (95-98%)",
    bh: 88,
  },
  {
    id: "u_s6",
    series: "iPhone 14",
    model: "iPhone 14",
    color: "Starlight",
    storage: "128GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "ZP/A",
    regStatus: "REGISTERED/KEMENPERIN",
    sim: SIM_UNLOCKED,
    act: "Sudah Aktivasi",
    conn: ["ALL OPERATOR", ...INDONESIAN_OPERATORS],
    modal: 5_000_000,
    setor: 6_750_000,
    actual: 7_050_000,
    seller: "nanda",
    sellerName: "Nanda",
    cust: "c_1",
    status: UnitStatus.SOLD,
    d: 36,
    imei14: "35617283940512",
    cond: "Like New (99%)",
    bh: 91,
  },
  {
    id: "u_s7",
    series: "iPhone 12",
    model: "iPhone 12 Pro",
    color: "Pacific Blue",
    storage: "128GB",
    cat: UnitCategory.IBOX,
    reg: "ID/A",
    modal: 4_000_000,
    setor: 5_750_000,
    actual: 6_000_000,
    seller: "fajar",
    sellerName: "Fajar",
    cust: "c_2",
    status: UnitStatus.SOLD,
    d: 40,
    imei14: "35738291046572",
    cond: "Good / Lecet Halus (90-94%)",
    bh: 85,
  },
  {
    id: "u_s8",
    series: "iPhone 13",
    model: "iPhone 13 mini",
    color: "Pink",
    storage: "128GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "SA/A",
    regStatus: "RESMI BEACUKAI",
    modal: 4_500_000,
    setor: 6_250_000,
    actual: 6_500_000,
    seller: "rizky",
    sellerName: "Rizky",
    cust: "c_3",
    status: UnitStatus.SOLD,
    d: 44,
    imei14: "35192837465018",
    cond: "Mulus (95-98%)",
    bh: 90,
  },
  {
    id: "u_s9",
    series: "iPhone 11",
    model: "iPhone 11",
    color: "Purple",
    storage: "128GB",
    cat: UnitCategory.IBOX,
    reg: "PA/A",
    modal: 3_500_000,
    setor: 5_250_000,
    actual: 5_500_000,
    seller: "sinta",
    sellerName: "Sinta",
    cust: "c_4",
    status: UnitStatus.SOLD,
    d: 46,
    imei14: "35847362519402",
    cond: "Good / Lecet Halus (90-94%)",
    bh: 83,
  },
  {
    id: "u_s10",
    series: "iPhone 12",
    model: "iPhone 12",
    color: "Blue",
    storage: "128GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "CH/A",
    regStatus: "RESMI BEACUKAI",
    modal: 4_500_000,
    setor: 6_250_000,
    actual: 6_550_000,
    seller: "dimas",
    sellerName: "Dimas",
    cust: "c_5",
    status: UnitStatus.SOLD,
    d: 49,
    imei14: "35516273849506",
    cond: "Mulus (95-98%)",
    bh: 87,
  },
  {
    id: "u_s11",
    series: "iPhone 14",
    model: "iPhone 14 Plus",
    color: "Midnight",
    storage: "256GB",
    cat: UnitCategory.IBOX,
    reg: "ID/A",
    modal: 5_500_000,
    setor: 7_250_000,
    actual: 7_600_000,
    seller: "putri",
    sellerName: "Putri",
    cust: "c_1",
    status: UnitStatus.SOLD,
    d: 52,
    imei14: "35394857612034",
    cond: "Like New (99%)",
    bh: 93,
  },
  {
    id: "u_s12",
    series: "iPhone 11",
    model: "iPhone 11 Pro",
    color: "Midnight Green",
    storage: "256GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "ZP/A",
    regStatus: "RESMI BEACUKAI",
    modal: 4_000_000,
    setor: 5_750_000,
    actual: 6_000_000,
    seller: "yoga",
    sellerName: "Yoga",
    cust: "c_2",
    status: UnitStatus.SOLD,
    d: 55,
    imei14: "35674839201548",
    cond: "Good / Lecet Halus (90-94%)",
    bh: 84,
  },
];

const ACTIVE_SPECS: ActiveSpec[] = [
  {
    id: "u_a1",
    batch: "po_1",
    series: "iPhone 16",
    model: "iPhone 16 Pro Max",
    color: "Desert Titanium",
    storage: "256GB",
    cat: UnitCategory.IBOX,
    reg: "PA/A",
    modal: 8_000_000,
    setor: 10_500_000,
    post: 11_200_000,
    minP: 10_200_000,
    imei14: "35901234567890",
    cond: "BNIB / Sealed",
    bh: 100,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a2",
    batch: "po_1",
    series: "iPhone 16",
    model: "iPhone 16",
    color: "Ultramarine",
    storage: "128GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "ZP/A",
    regStatus: "RESMI BEACUKAI",
    modal: 6_000_000,
    setor: 8_200_000,
    post: 8_900_000,
    minP: 8_000_000,
    imei14: "35812345678901",
    cond: "Like New (99%)",
    bh: 98,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a3",
    batch: "po_2",
    series: "iPhone Air",
    model: "iPhone Air",
    color: "Sky Blue",
    storage: "256GB",
    cat: UnitCategory.BEA_CUKAI,
    reg: "LL/A",
    regStatus: "REGISTERED/KEMENPERIN",
    sim: SIM_UNLOCKED,
    act: "Sudah Aktivasi",
    conn: ["ALL OPERATOR", ...INDONESIAN_OPERATORS],
    modal: 6_500_000,
    setor: 8_800_000,
    post: 9_500_000,
    minP: 8_500_000,
    imei14: "35723456789012",
    cond: "Like New (99%)",
    bh: 99,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a4",
    batch: "po_2",
    series: "iPhone 17",
    model: "iPhone 17 Pro",
    color: "Cosmic Orange",
    storage: "256GB",
    cat: UnitCategory.IBOX,
    reg: "ID/A",
    modal: 7_000_000,
    setor: 9_600_000,
    post: 10_300_000,
    minP: 9_300_000,
    imei14: "35634567890123",
    cond: "BNIB / Sealed",
    bh: 100,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a5",
    batch: "po_2",
    series: "iPhone 18",
    model: "iPhone 18 Pro",
    color: "Burgundy",
    storage: "256GB",
    cat: UnitCategory.INTER,
    reg: "LL/A",
    sim: SIM_LOCKED,
    locked_carrier: "AT&T",
    carrier_setting_status: "Proses Setting",
    carrier_notes: "Setting AT&T dengan RSIM QPE sebelum serah terima.",
    uses_rsim: "Ya",
    act: "Belum Aktivasi",
    conn: ["Belum Aktivasi / Belum di-Unblock"],
    modal: 5_500_000,
    setor: 7_600_000,
    post: 8_200_000,
    minP: 7_400_000,
    imei14: "35545678901234",
    cond: "Like New (99%)",
    bh: 97,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a6",
    batch: "po_2",
    series: "iPhone 13",
    model: "iPhone 13 Pro",
    color: "Alpine Green",
    storage: "256GB",
    cat: UnitCategory.INTER,
    reg: "J/A",
    sim: SIM_LOCKED,
    locked_carrier: "SoftBank",
    carrier_setting_status: "Belum Disetting",
    carrier_notes: "SoftBank JP butuh RSIM terbaru.",
    uses_rsim: "Ya",
    act: "Belum Aktivasi",
    conn: ["Telkomsel", "by.U"],
    modal: 4_000_000,
    setor: 5_600_000,
    post: 6_200_000,
    minP: 5_400_000,
    imei14: "35456789012345",
    cond: "Mulus (95-98%)",
    bh: 90,
    status: UnitStatus.PENDING,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a7",
    batch: "po_2",
    series: "iPhone 13",
    model: "iPhone 13 Pro",
    color: "Sierra Blue",
    storage: "128GB",
    cat: UnitCategory.INTER,
    reg: "LL/A",
    sim: SIM_UNLOCKED,
    act: "Sudah Aktivasi",
    conn: ["ALL OPERATOR", ...INDONESIAN_OPERATORS],
    modal: 4_500_000,
    setor: 6_200_000,
    post: 6_800_000,
    minP: 6_000_000,
    imei14: "35367890123456",
    cond: "Mulus (95-98%)",
    bh: 93,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
  {
    id: "u_a8",
    batch: "po_2",
    series: "iPhone Duo",
    model: "iPhone Duo",
    color: "Night Sky",
    storage: "256GB",
    cat: UnitCategory.WIFI_ONLY,
    reg: "LL/A",
    modal: 2_500_000,
    setor: 3_600_000,
    post: 4_100_000,
    minP: 3_400_000,
    imei14: "35278901234567",
    cond: "Fair / Dent Ringan (85-89%)",
    bh: 86,
    status: UnitStatus.AVAILABLE,
    vis: UnitVisibility.TAMPIL_KE_SELLER,
  },
];

async function main(): Promise<void> {
  console.log("🌱 Seeding AG CELL demo database (Tahap 3)...");

  await prisma.appSetting.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      seed_version: "9.1",
    },
  });
  console.log("✅ AppSetting upserted");

  const allowDemo =
    process.env.ALLOW_DEMO_SEED === "true" ||
    process.env.NODE_ENV !== "production";
  if (!allowDemo) {
    console.log(
      "⚠️  Skipping demo data in production (set ALLOW_DEMO_SEED=true to override).",
    );
    return;
  }

  const userMap = new Map<string, string>();
  for (const seedUser of USERS) {
    const passwordHash = await argon2.hash(passwordFor(seedUser));
    const created = await prisma.user.upsert({
      where: { username: seedUser.username },
      update: {
        name: seedUser.name,
        role: seedUser.role,
        seller_group: seedUser.sellerGroup,
        password_hash: passwordHash,
        target_margin: seedUser.targetMargin,
        active: true,
      },
      create: {
        username: seedUser.username,
        name: seedUser.name,
        role: seedUser.role,
        seller_group: seedUser.sellerGroup,
        password_hash: passwordHash,
        target_margin: seedUser.targetMargin,
        active: true,
      },
    });
    userMap.set(seedUser.username, created.id);
  }
  console.log(`✅ ${USERS.length} users upserted`);

  await prisma.supplier.upsert({
    where: { id: "sup_1" },
    update: {},
    create: {
      id: "sup_1",
      name: "PT Erajaya / Distributor Resmi",
      phone: "021-5088-1000",
      address: "Jakarta",
      status: SupplierStatus.ACTIVE,
      note: "Unit resmi iBox & Bea Cukai",
    },
  });
  await prisma.supplier.upsert({
    where: { id: "sup_2" },
    update: {},
    create: {
      id: "sup_2",
      name: "Global Mobile Importir",
      phone: "0811-9000-2211",
      address: "Batam / Surabaya",
      status: SupplierStatus.ACTIVE,
      note: "Unit Inter AT&T & WiFi Only (Core Team)",
    },
  });
  console.log("✅ 2 suppliers upserted");

  const customerIds = ["c_1", "c_2", "c_3", "c_4", "c_5"];
  const customerNames = [
    "Budi Santoso",
    "Andi Wijaya",
    "Dewi Lestari",
    "Rendra Pratama",
    "Citra Kirana",
  ];
  const customerPhones = [
    "0812-1111-2222",
    "0813-3333-4444",
    "0815-5555-6666",
    "0817-7777-8888",
    "0818-9999-0000",
  ];
  const customerAddresses = [
    "Surabaya",
    "Sidoarjo",
    "Malang",
    "Gresik",
    "Surabaya",
  ];
  for (let i = 0; i < customerIds.length; i++) {
    await prisma.customer.upsert({
      where: { id: customerIds[i] },
      update: {},
      create: {
        id: customerIds[i],
        name: customerNames[i],
        phone: customerPhones[i],
        address: customerAddresses[i],
      },
    });
  }
  console.log("✅ 5 customers upserted");

  await prisma.purchase.upsert({
    where: { id: "po_1" },
    update: {},
    create: {
      id: "po_1",
      code: "PO-2026-001",
      date: daysAgo(65),
      supplier_id: "sup_1",
      supplier_name: "PT Erajaya / Distributor Resmi",
      unit_count: 14,
      total_cost: 75_000_000n,
      payable: 0n,
      status: PurchaseStatus.RECEIVED,
      note: "Batch 1 Modal Kerja Awal (Rp75jt)",
    },
  });
  await prisma.purchase.upsert({
    where: { id: "po_2" },
    update: {},
    create: {
      id: "po_2",
      code: "PO-2026-002",
      date: daysAgo(12),
      supplier_id: "sup_2",
      supplier_name: "Global Mobile Importir",
      unit_count: 6,
      total_cost: 30_000_000n,
      payable: 0n,
      status: PurchaseStatus.RECEIVED,
      note: "Batch 2 Reinvestasi Kas (Rp30jt)",
    },
  });
  console.log("✅ 2 purchases upserted");

  for (const s of SOLD_SPECS) {
    const reqSim =
      s.cat === UnitCategory.INTER ||
      (s.cat === UnitCategory.BEA_CUKAI &&
        s.regStatus === "REGISTERED/KEMENPERIN");
    const isWifi = s.cat === UnitCategory.WIFI_ONLY;
    const locked = reqSim && s.sim === SIM_LOCKED;
    const soldAt = daysAgo(s.d);
    const warrantyStart = soldAt;
    const warrantyEnd = addDays(soldAt.toISOString(), 30);

    const supplierId = (
      [UnitCategory.IBOX, UnitCategory.BEA_CUKAI] as UnitCategory[]
    ).includes(s.cat)
      ? "sup_1"
      : "sup_2";
    const supplierName =
      supplierId === "sup_1"
        ? "PT Erajaya / Distributor Resmi"
        : "Global Mobile Importir";

    await prisma.phoneUnit.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        batch_id: "po_1",
        is_deleted: false,
        supplier_id: supplierId,
        supplier_name: supplierName,
        series: s.series,
        model: s.model,
        color: s.color,
        storage: s.storage,
        category: s.cat,
        region_code: s.reg,
        imei_1: makeValidImei(s.imei14),
        imei_2: null,
        serial_number: `DN${s.imei14.slice(-6)}AG`,
        condition: s.cond,
        battery_health: s.bh,
        cycle_count: Math.max(10, (100 - s.bh) * 28),
        completeness: s.cond.includes("BNIB") ? "Fullset Segel" : "Fullset Ori",
        warranty_status:
          s.cat === UnitCategory.IBOX
            ? s.bh >= 95
              ? "Garansi Aktif"
              : "Garansi Habis"
            : "Garansi Tidak Diketahui",
        warranty_expiry:
          s.cat === UnitCategory.IBOX && s.bh >= 95
            ? new Date("2027-08-15")
            : null,
        imei_reg_status:
          s.cat === UnitCategory.BEA_CUKAI ? (s.regStatus ?? null) : null,
        sim_status: isWifi
          ? SimStatus.NOT_APPLICABLE
          : reqSim
            ? (s.sim ?? null)
            : null,
        locked_carrier: locked ? "AT&T" : null,
        carrier_setting_status: locked ? "Belum Disetting" : null,
        carrier_notes: locked ? "" : null,
        uses_rsim: locked ? "Ya" : null,
        current_connectivity: isWifi
          ? ["WiFi Only"]
          : reqSim
            ? (s.conn ?? [])
            : [],
        activation_status: reqSim ? (s.act ?? null) : null,
        post_activation_connectivity: reqSim
          ? "All Operator — Terverifikasi"
          : null,
        post_activation_badge: "TERVERIFIKASI",
        capital_cost: BigInt(s.modal),
        additional_cost: 0n,
        official_setor: BigInt(s.setor),
        initial_margin: BigInt(s.setor - s.modal),
        posting_price: BigInt(s.setor + 500_000),
        minimum_price: BigInt(s.setor - 200_000),
        market_price_min: BigInt(s.setor - 100_000),
        market_price_max: BigInt(s.setor + 500_000 + 300_000),
        actual_selling_price: BigInt(s.actual),
        actual_store_profit: BigInt(s.setor - s.modal),
        status: s.status,
        visibility: UnitVisibility.TAMPIL_KE_SELLER,
        location: "Etalase Utama AG CELL",
        internal_notes: "Batch 1 terverifikasi.",
        warranty_days: 30,
        warranty_start_at: warrantyStart,
        warranty_end_at: warrantyEnd,
        sold_by: userMap.get(s.seller) ?? null,
        sold_by_name: s.sellerName,
        customer_id: s.cust,
        created_at: daysAgo(65),
        updated_at: soldAt,
      },
    });
  }
  console.log(`✅ ${SOLD_SPECS.length} sold units upserted`);

  for (const a of ACTIVE_SPECS) {
    const reqSim =
      a.cat === UnitCategory.INTER ||
      (a.cat === UnitCategory.BEA_CUKAI &&
        a.regStatus === "REGISTERED/KEMENPERIN");
    const isWifi = a.cat === UnitCategory.WIFI_ONLY;
    const locked = reqSim && a.sim === SIM_LOCKED;

    const supplierId = (
      [UnitCategory.IBOX, UnitCategory.BEA_CUKAI] as UnitCategory[]
    ).includes(a.cat)
      ? "sup_1"
      : "sup_2";
    const supplierName =
      supplierId === "sup_1"
        ? "PT Erajaya / Distributor Resmi"
        : "Global Mobile Importir";

    await prisma.phoneUnit.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        batch_id: a.batch,
        is_deleted: false,
        supplier_id: supplierId,
        supplier_name: supplierName,
        series: a.series,
        model: a.model,
        color: a.color,
        storage: a.storage,
        category: a.cat,
        region_code: a.reg,
        imei_1: makeValidImei(a.imei14),
        imei_2: null,
        serial_number: `DN${a.imei14.slice(-6)}AG`,
        condition: a.cond,
        battery_health: a.bh,
        cycle_count: Math.max(10, (100 - a.bh) * 28),
        completeness: a.cond.includes("BNIB") ? "Fullset Segel" : "Fullset Ori",
        warranty_status:
          a.cat === UnitCategory.IBOX
            ? a.bh >= 95
              ? "Garansi Aktif"
              : "Garansi Habis"
            : "Garansi Tidak Diketahui",
        warranty_expiry:
          a.cat === UnitCategory.IBOX && a.bh >= 95
            ? new Date("2027-08-15")
            : null,
        imei_reg_status:
          a.cat === UnitCategory.BEA_CUKAI ? (a.regStatus ?? null) : null,
        sim_status: isWifi
          ? SimStatus.NOT_APPLICABLE
          : reqSim
            ? (a.sim ?? null)
            : null,
        locked_carrier: locked ? (a.locked_carrier ?? "AT&T") : null,
        carrier_setting_status: locked
          ? (a.carrier_setting_status ?? "Belum Disetting")
          : null,
        carrier_notes: locked ? (a.carrier_notes ?? "") : null,
        uses_rsim: locked ? (a.uses_rsim ?? "Ya") : null,
        current_connectivity: isWifi
          ? ["WiFi Only"]
          : reqSim
            ? (a.conn ?? [])
            : [],
        activation_status: reqSim ? (a.act ?? null) : null,
        post_activation_connectivity: reqSim ? "Belum Diketahui" : null,
        post_activation_badge: "ESTIMASI",
        capital_cost: BigInt(a.modal),
        additional_cost: 0n,
        official_setor: BigInt(a.setor),
        initial_margin: BigInt(a.setor - a.modal),
        posting_price: BigInt(a.post),
        minimum_price: BigInt(a.minP),
        market_price_min: BigInt(a.setor - 100_000),
        market_price_max: BigInt(a.post + 300_000),
        actual_selling_price: null,
        actual_store_profit: 0n,
        status: a.status,
        visibility: a.vis,
        location: "Etalase Utama AG CELL",
        internal_notes: "Stok aktif v9.1.",
        warranty_days: 30,
        warranty_start_at: null,
        warranty_end_at: null,
        sold_by: null,
        sold_by_name: null,
        customer_id: null,
        created_at: daysAgo(12),
        updated_at: daysAgo(2),
      },
    });
  }
  console.log(`✅ ${ACTIVE_SPECS.length} active units upserted`);

  for (let idx = 0; idx < SOLD_SPECS.length; idx++) {
    const s = SOLD_SPECS[idx];
    const invoiceNum = String(idx + 1).padStart(3, "0");
    await prisma.sale.upsert({
      where: { id: `sale_${idx + 1}` },
      update: {},
      create: {
        id: `sale_${idx + 1}`,
        invoice: `INV-2026-${invoiceNum}`,
        unit_id: s.id,
        model: s.model,
        color: s.color,
        storage: s.storage,
        category: s.cat,
        imei_1: makeValidImei(s.imei14),
        seller_id: userMap.get(s.seller) ?? null,
        seller_name: s.sellerName,
        customer_id: s.cust,
        capital_cost: BigInt(s.modal),
        official_setor: BigInt(s.setor),
        actual_selling_price: BigInt(s.actual),
        toko_margin: BigInt(s.setor - s.modal),
        seller_spread: BigInt(s.actual - s.setor),
        payment_method: idx % 2 === 0 ? PaymentMethod.BANK : PaymentMethod.CASH,
        status: SaleStatus.VERIFIED,
        verified_at: daysAgo(s.d),
        verified_by: userMap.get("superadmin") ?? null,
        notes: null,
        created_at: daysAgo(s.d),
      },
    });
  }
  console.log(`✅ ${SOLD_SPECS.length} sales upserted`);

  await prisma.cashAccount.upsert({
    where: { id: "acc_bca" },
    update: {},
    create: {
      id: "acc_bca",
      name: "BCA Operasional",
      type: CashAccountType.BANK,
      balance: 46_000_000n,
    },
  });
  await prisma.cashAccount.upsert({
    where: { id: "acc_cash" },
    update: {},
    create: {
      id: "acc_cash",
      name: "Kas Tunai Toko",
      type: CashAccountType.CASH,
      balance: 15_000_000n,
    },
  });
  await prisma.cashAccount.upsert({
    where: { id: "acc_res" },
    update: {},
    create: {
      id: "acc_res",
      name: "Dana Cadangan Darurat (BANK)",
      type: CashAccountType.RESERVE,
      balance: 25_000_000n,
    },
  });
  console.log("✅ 3 cash accounts upserted");

  const txData = [
    {
      id: "tx_1",
      date: daysAgo(70),
      type: CashTransactionType.IN,
      category: "Modal Awal",
      account_id: "acc_bca",
      amount: 75_000_000n,
      note: "Alokasi 75% modal pembelian unit",
    },
    {
      id: "tx_2",
      date: daysAgo(70),
      type: CashTransactionType.IN,
      category: "Modal Awal",
      account_id: "acc_res",
      amount: 25_000_000n,
      note: "Alokasi 25% dana cadangan 3 bulan",
    },
    {
      id: "tx_3",
      date: daysAgo(65),
      type: CashTransactionType.OUT,
      category: "Pembelian Stok",
      account_id: "acc_bca",
      amount: 75_000_000n,
      note: "PO-2026-001 Batch 1",
    },
    {
      id: "tx_4",
      date: daysAgo(20),
      type: CashTransactionType.IN,
      category: "Setoran Penjualan",
      account_id: "acc_bca",
      amount: 76_000_000n,
      note: "Setoran penjualan via BANK",
    },
    {
      id: "tx_5",
      date: daysAgo(20),
      type: CashTransactionType.IN,
      category: "Setoran Penjualan",
      account_id: "acc_cash",
      amount: 15_000_000n,
      note: "Setoran penjualan via CASH",
    },
    {
      id: "tx_6",
      date: daysAgo(12),
      type: CashTransactionType.OUT,
      category: "Pembelian Stok",
      account_id: "acc_bca",
      amount: 30_000_000n,
      note: "PO-2026-002 Batch 2",
    },
  ];
  for (const tx of txData) {
    await prisma.cashTransaction.upsert({
      where: { id: tx.id },
      update: {},
      create: tx,
    });
  }
  console.log("✅ 6 cash transactions upserted");

  const dueBase = new Date("2027-01-05T00:00:00.000Z");
  for (let i = 0; i < 24; i++) {
    await prisma.installment.upsert({
      where: { month: i + 1 },
      update: {},
      create: {
        month: i + 1,
        due_date: addDays(dueBase.toISOString(), i * 30),
        amount: 5_700_000n,
        status: InstallmentStatus.UNPAID,
        paid_at: null,
      },
    });
  }
  console.log("✅ 24 installments upserted");

  console.log("🎉 Seed completed successfully!");
  console.log("");
  console.log("📊 Reconciliation targets:");
  console.log(
    "  - Total equity (opCash + activeStockModal + resCash) = Rp130.000.000",
  );
  console.log("  - Margin (revenue - HPP) = Rp30.000.000");
  console.log("    - Core Team margin = Rp16.000.000");
  console.log("    - Regular Seller margin = Rp14.000.000");
  console.log("  - HPP (sold units capital_cost) = Rp61.000.000");
  console.log("  - Revenue (sold units official_setor) = Rp91.000.000");
  console.log("  - Active stock modal = Rp44.000.000");
  console.log("  - Operational cash (BCA + Cash) = Rp61.000.000");
  console.log("  - Reserve = Rp25.000.000");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
