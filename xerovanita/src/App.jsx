import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Goals from "./pages/Goals";
import Analytics from "./pages/Analytics";
import Receipts from "./pages/Receipts";
import SavedMoney from "./pages/SavedMoney";
import Budget from "./pages/Budget";
import FutureLab from "./pages/FutureLab";
import { FinanceProvider, useFinance } from "./context/FinanceContext";
import { ToastProvider } from "./components/ToastProvider";

function ProtectedRoute({ children }) {
  const { user } = useFinance();
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user, loading } = useFinance();

  if (loading) {
    return (
      <main className="grid min-h-[calc(100vh-145px)] place-items-center">
        <p className="text-sm text-slate-500">Loading your workspace…</p>
      </main>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Auth />} />
      <Route path="/signup" element={user ? <Navigate to="/dashboard" replace /> : <Auth initialMode="signup" />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/goals" element={<ProtectedRoute><Goals /></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
      <Route path="/transactions" element={<Navigate to="/receipts" replace />} />
      <Route path="/receipts" element={<ProtectedRoute><Receipts /></ProtectedRoute>} />
      <Route path="/saved-money" element={<ProtectedRoute><SavedMoney /></ProtectedRoute>} />
      <Route path="/budget" element={<ProtectedRoute><Budget /></ProtectedRoute>} />
      <Route path="/future-lab" element={<ProtectedRoute><FutureLab /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <FinanceProvider>
          <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-700">
            <Navbar />
            <div className="flex-1">
              <AppRoutes />
            </div>
            <Footer />
          </div>
        </FinanceProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
