import { Link, NavLink } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";

export default function Navbar() {
  const { user, logout } = useFinance();
  const active = Boolean(user);

  return (
    <nav className="sticky top-0 z-50 h-16 border-b border-[#E2E8F0] bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          {/* INSERT YOUR LOGO IMAGE PATH HERE */}
          <img src="/logo.png" alt="Xerovanita Logo" className="h-9 w-9 rounded-lg object-contain" />
          <span className="text-lg font-semibold tracking-tight text-[#1E293B]">Xerovanita</span>
        </Link>

        {active && (
          <div className="ml-10 hidden items-center gap-1 sm:flex">
            <NavLink to="/dashboard" className={({ isActive }) => `rounded-lg px-3 py-2 text-sm transition-all ${isActive ? "bg-[#D1FAE5] text-[#10B981]" : "text-[#64748B] hover:text-[#1E293B]"}`}>Dashboard</NavLink>
            <NavLink to="/analytics" className={({ isActive }) => `rounded-lg px-3 py-2 text-sm transition-all ${isActive ? "bg-[#D1FAE5] text-[#10B981]" : "text-[#64748B] hover:text-[#1E293B]"}`}>Analytics</NavLink>
            <NavLink to="/transactions" className={({ isActive }) => `rounded-lg px-3 py-2 text-sm transition-all ${isActive ? "bg-[#D1FAE5] text-[#10B981]" : "text-[#64748B] hover:text-[#1E293B]"}`}>Transactions</NavLink>
            <NavLink to="/budget" className={({ isActive }) => `rounded-lg px-3 py-2 text-sm transition-all ${isActive ? "bg-[#D1FAE5] text-[#10B981]" : "text-[#64748B] hover:text-[#1E293B]"}`}>Budget</NavLink>
            <NavLink to="/goals" className={({ isActive }) => `rounded-lg px-3 py-2 text-sm transition-all ${isActive ? "bg-[#D1FAE5] text-[#10B981]" : "text-[#64748B] hover:text-[#1E293B]"}`}>Goals</NavLink>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {!active && (
            <>
              <Link to="/login" className="rounded-lg bg-[#102A43] px-3 py-2 text-sm font-medium text-white hover:bg-[#164E63]">Sign In</Link>
            </>
          )}
          {user && (
            <>
              <span className="hidden text-sm text-[#64748B] sm:block">{user.displayName || "My account"}</span>
              <button onClick={logout} className="rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2 text-sm font-medium text-[#1E293B]">Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
