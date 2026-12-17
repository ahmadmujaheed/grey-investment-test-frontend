import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import DashboardLayout from "./layout/DashboardLayout";
import UserLayout from "./layout/UserLayout";
import SuperAdminLayout from "./layout/SuperAdminLayout";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import Dashboard from "./pages/Dashboard";
import Investment from "./pages/Investment";
import Users from "./pages/Users";
import UserDetails from "./pages/UserDetails";
import UserInvestmentStatement from "./pages/UserInvestmentStatement";
import Settings from "./pages/Settings";
import MaintenanceFeeHistory from "./pages/MaintenanceFeeHistory";
import Request from "./pages/Request";
import Profile from "./pages/Profile";
import UserDashboard from "./pages/investor/Dashboard";
import UserSettings from "./pages/investor/Settings";
import UserProfile from "./pages/investor/Profile";
import UserInvestment from "./pages/investor/Investments";
import InvestmentDetails from "./pages/investor/InvestmentDetails";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminInvestmentDetails from "./components/AdminInvestmentDetails";

const App = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<Login />} />
      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="investment" element={<Investment />} />
          <Route path="investment/:id" element={<AdminInvestmentDetails />} />
          <Route path="users" element={<Users />} />
          <Route path="users/:id" element={<UserDetails />} />
          <Route path="users/:userId/investment/:investmentId" element={<UserInvestmentStatement />} />
          <Route path="settings" element={<Settings />} />
          <Route path="maintenance-fees" element={<MaintenanceFeeHistory />} />
          <Route path="settings/maintenance-fees" element={<Navigate to="/dashboard/maintenance-fees" replace />} />
          <Route path="profile" element={<Profile />} />
          <Route path="requests" element={<Request />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute allowedRole="superadmin" />}>
        <Route path="/superadmin" element={<SuperAdminLayout />}>
          <Route index element={<SuperAdminDashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="users/:id" element={<UserDetails />} />
          <Route path="users/:userId/investment/:investmentId" element={<UserInvestmentStatement />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute allowedRole="user" />}>
        <Route path="/user-dashboard" element={<UserLayout />}>
          <Route path="user-investments/investment/:id" element={<InvestmentDetails />} />
          <Route index element={<UserDashboard />} />
          <Route path="user-investments" element={<UserInvestment />} />
          <Route path="user-settings" element={<UserSettings />} />
          <Route path="user-profile" element={<UserProfile />} />
        </Route>
      </Route>
      <Route path="*" element={<div className="min-h-screen app-route-error"><div className="text-center space-y-2"><h1 className="text-4xl font-black text-rose-500">404</h1><p className="text-sm app-muted">Page not found or access unauthorized</p></div></div>} />
    </Routes>
  </>
);

export default App;
