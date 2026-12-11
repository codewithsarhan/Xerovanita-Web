import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Goals from "./pages/Goals";
import Analytics from "./pages/Analytics";
import Transactions from "./pages/Transactions";
import Budget from "./pages/Budget";
import { FinanceProvider, useFinance } from "./context/FinanceContext";

function AppRoutes() {
  const { user, loading } = useFinance();

  if (loading) {
    return (
      <main className="grid min-h-[calc(100vh-145px)] place-items-center">
        <p className="text-sm text-[#64748B]">Loading your workspace…</p>
      </main>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/goals" element={<Goals />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/budget" element={<Budget />} />
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <FinanceProvider>
        <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
          <Navbar />
          <div className="flex-1">
            <AppRoutes />
          </div>
          <Footer />
        </div>
      </FinanceProvider>
    </BrowserRouter>
  );
}
