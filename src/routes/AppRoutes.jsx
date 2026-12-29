import { Routes, Route, Navigate } from "react-router-dom";
import DashboardPage from "../pages/DashboardPage.jsx";
import StockPage from "../pages/StockPage.jsx";
import MasterDataPage from "../pages/MasterDataPage.jsx";
import PosPage from "../pages/PosPage.jsx";
import SellerHistoryPage from "../pages/SellerHistoryPage.jsx";
import PurchasingPage from "../pages/PurchasingPage.jsx";
import SellersPage from "../pages/SellersPage.jsx";
import FinancePage from "../pages/FinancePage.jsx";
import ReportsPage from "../pages/ReportsPage.jsx";
import SystemPage from "../pages/SystemPage.jsx";

const sharedRoutes = [
  { path: "/stock", Page: StockPage },
  { path: "/pos", Page: PosPage },
];

const sellerRoutes = [{ path: "/history", Page: SellerHistoryPage }];

const staffRoutes = [
  { path: "/dashboard", Page: DashboardPage },
  { path: "/master", Page: MasterDataPage },
  { path: "/purchasing", Page: PurchasingPage },
  { path: "/sellers", Page: SellersPage },
  { path: "/finance", Page: FinancePage },
  { path: "/reports", Page: ReportsPage },
  { path: "/system", Page: SystemPage },
];

export default function AppRoutes({ isSeller }) {
  const routes = [...sharedRoutes, ...(isSeller ? sellerRoutes : staffRoutes)];
  const home = isSeller ? "/stock" : "/dashboard";

  return (
    <Routes>
      {routes.map(({ path, Page }) => (
        <Route key={path} path={path} element={<Page />} />
      ))}
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
