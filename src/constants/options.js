export const REPORT_TYPES = [
  { id: 'sales', label: '1. Laporan Penjualan' },
  { id: 'stock', label: '2. Laporan Stok (Aktif)' },
  { id: 'purchases', label: '3. Laporan Pembelian' },
  { id: 'hpp', label: '4. Laporan HPP' },
  { id: 'margin', label: '5. Laporan Margin' },
  { id: 'seller', label: '6. Laporan Seller' },
  { id: 'ranking', label: '7. Laporan Ranking' },
  { id: 'bonus', label: '8. Laporan Bonus' },
  { id: 'customer', label: '9. Laporan Pelanggan' },
  { id: 'supplier', label: '10. Laporan Supplier' },
  { id: 'cashflow', label: '11. Laporan Cash Flow' },
  { id: 'reserve', label: '12. Laporan Dana Cadangan' },
  { id: 'installment', label: '13. Laporan Cicilan' },
  { id: 'pnl', label: '14. Laporan Laba Rugi' },
  { id: 'distribution', label: '15. Laporan Distribusi Hasil' },
  { id: 'audit', label: '16. Laporan Audit' },
  { id: 'cancelled', label: '17. Transaksi Pending / Batal' },
  { id: 'returns', label: '18. Laporan Retur' },
];

export const DEFAULT_PERMISSIONS = {
  regularOfficialOnly: true, // Regular Seller strictly iBox & Bea Cukai
  coreAllCategories: true,   // Core Team sees all 4 categories
  adminCanExport: false,
  adminCanViewQc: false,
  sellerCanSubmitUnit: true,
  sellerCanRequestPrice: true,
  sellerCanDownloadMedia: true,
};
