import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-[#64748B] sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          {/* INSERT YOUR LOGO IMAGE PATH HERE */}
          <img src="/logo.png" alt="Xerovanita Logo" className="h-7 w-7 rounded-md object-contain" />
          <span>© {new Date().getFullYear()} Xerovanita</span>
        </div>
        <nav className="flex gap-5">
          <Link to="/dashboard" className="hover:text-[#1E293B]">Dashboard</Link>
          <Link to="/analytics" className="hover:text-[#1E293B]">Analytics</Link>
          <Link to="/goals" className="hover:text-[#1E293B]">Goals</Link>
        </nav>
      </div>
    </footer>
  );
}
