import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function Budget() {
  const { data, user, saveSplitRatio, updateProfile } = useFinance();
  const [needs, setNeeds] = useState(data.splitRatio?.needs ?? 50);
  const [wants, setWants] = useState(data.splitRatio?.wants ?? 30);
  const [savings, setSavings] = useState(data.splitRatio?.savings ?? 20);
  const [limit, setLimit] = useState(data.profile?.monthlyBudgetLimit ?? 50000);
  const [saved, setSaved] = useState(false);
  if (!user) return <Navigate to="/login" replace />;

  const monthExpense = (data.transactions || []).filter((item) => item.type === "expense" && item.date?.startsWith(new Date().toISOString().slice(0, 7))).reduce((sum, item) => sum + Number(item.amount), 0);
  const monthIncome = (data.transactions || []).filter((item) => item.type === "income" && item.date?.startsWith(new Date().toISOString().slice(0, 7))).reduce((sum, item) => sum + Number(item.amount), 0);
  const total = needs + wants + savings;

  const save = () => {
    saveSplitRatio({ needs, wants, savings });
    updateProfile({ monthlyBudgetLimit: Number(limit) });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header><p className="text-sm text-[#64748B]">Plan and allocate</p><h1 className="mt-1 text-2xl font-semibold text-[#1E293B]">Budget studio</h1></header>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold text-[#1E293B]">Income split</h2><p className="mt-1 text-sm text-[#64748B]">This month: {formatPKR(monthIncome)}</p></div>{saved && <span className="rounded-full bg-[#D1FAE5] px-3 py-1 text-xs font-semibold text-[#10B981]">Saved</span>}</div>
          <div className="mt-6 space-y-6">
            {[["Needs", needs, setNeeds, "#102A43"], ["Wants", wants, setWants, "#34D399"], ["Savings", savings, setSavings, "#10B981"]].map(([label, value, setter, color]) => (
              <div key={label}><div className="mb-2 flex justify-between text-sm"><span className="text-[#64748B]">{label}</span><span className="font-semibold tabular-nums text-[#1E293B]">{value}% · {formatPKR(monthIncome * value / 100)}</span></div><input type="range" min="0" max="100" value={value} onChange={(e) => setter(Number(e.target.value))} className="w-full accent-[#102A43]" /><div className="h-1 rounded-full" style={{ background: `${color}33` }} /></div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-5"><span className={`text-sm font-medium ${total === 100 ? "text-[#10B981]" : "text-[#E11D48]"}`}>Total allocation: {total}%</span><button onClick={save} disabled={total !== 100} className="rounded-lg bg-[#102A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#164E63] disabled:cursor-not-allowed disabled:opacity-50">Save plan</button></div>
        </section>
        <aside className="space-y-6">
          <section className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]"><h2 className="font-semibold text-[#1E293B]">Monthly limit</h2><label className="mt-4 block text-sm text-[#64748B]">Budget limit (PKR)<input type="number" min="0" value={limit} onChange={(e) => setLimit(e.target.value)} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]" /></label></section>
          <section className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]"><p className="text-sm text-[#64748B]">Spent this month</p><p className="mt-2 text-2xl font-semibold tabular-nums text-[#1E293B]">{formatPKR(monthExpense)}</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-[#D1FAE5]"><div className={`h-full rounded-full ${monthExpense > Number(limit) ? "bg-[#E11D48]" : "bg-[#102A43]"}`} style={{ width: `${Math.min(Number(limit) ? monthExpense / Number(limit) * 100 : 0, 100)}%` }} /></div><p className="mt-2 text-xs text-[#64748B]">{formatPKR(Math.max(Number(limit) - monthExpense, 0))} remaining</p></section>
        </aside>
      </div>
    </main>
  );
}
