import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white px-4 py-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <img src="/xerovanita-logo.png" alt="Xerovanita" className="h-6 w-auto object-contain" />
            <span className="text-sm font-bold text-slate-900">Xerovanita</span>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <Link to="/receipts" className="hover:text-slate-900">Receipts</Link>
            <Link to="/saved-money" className="hover:text-slate-900">Saved Money</Link>
            <Link to="/budget" className="hover:text-slate-900">Budgets</Link>
            <Link to="/goals" className="hover:text-slate-900">Goals</Link>
            <span>© {new Date().getFullYear()} Xerovanita</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
