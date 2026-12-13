import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import SettingsModal from "./SettingsModal";

const links = [
  ["Dashboard", "/dashboard"],
  ["Transactions", "/transactions"],
  ["Budgets", "/budget"],
  ["Goals", "/goals"],
  ["Future Lab", "/future-lab"],
  ["Impulse Shield", "/impulse-shield"],
];

export default function Navbar() {
  const { user, data, logout } = useFinance();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fullName = data.profile?.fullName || data.profile?.name || user?.displayName || "My account";

  return (
    <nav className="sticky top-0 z-50 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
          <img src="/xerovanita-logo.png" alt="Xerovanita" className="h-8 w-auto object-contain" />
          <span className="text-base font-bold tracking-tight text-slate-900">Xerovanita</span>
        </Link>

        {user && (
          <div className="hidden items-center gap-1 md:flex md:flex-1 md:justify-center">
            {links.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ease-out ${isActive ? "bg-[#EFF6FF] text-[#2563EB]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                {label}
              </NavLink>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {!user && <Link to="/login" className="h-10 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-[#1D4ED8]">Sign in</Link>}
          {user && (
            <>
              <div className="hidden max-w-[180px] text-right md:block">
                <p className="text-sm font-semibold text-slate-900">{fullName}</p>
                </div>
                <button type="button" onClick={() => setSettingsOpen(true)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-300">Settings</button>
              <button onClick={() => { setOpen(false); logout(); }} className="h-9 rounded-lg border border-[#FECACA] bg-white px-3 text-sm font-medium text-[#DC2626] transition-all duration-150 hover:bg-[#FEF2F2]">Logout</button>
              <button type="button" aria-label="Open navigation" onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-700 md:hidden"><Menu className="h-5 w-5" /></button>
            </>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true">
          <button aria-label="Close navigation" className="absolute inset-0 bg-slate-900/20" onClick={() => setOpen(false)} />
          <aside className="absolute right-0 top-0 h-full w-[280px] border-l border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">{fullName}</span>
              <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-5 flex flex-col gap-1">
              {links.map(([label, to]) => (
                <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-medium ${isActive ? "bg-[#EFF6FF] text-[#2563EB]" : "text-slate-700"}`}>{label}</NavLink>
              ))}
              <button onClick={() => { setOpen(false); setSettingsOpen(true); }} className="mt-2 h-10 rounded-lg border border-slate-200 text-sm font-medium text-slate-700">Settings</button>
              <button onClick={() => { setOpen(false); logout(); }} className="mt-3 h-10 rounded-lg border border-[#FECACA] text-sm font-medium text-[#DC2626]">Logout</button>
            </div>
          </aside>
        </div>
      )}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </nav>
  );
}
