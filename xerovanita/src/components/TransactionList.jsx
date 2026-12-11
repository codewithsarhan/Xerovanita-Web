import { useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function TransactionList({ transactions }) {
  const { deleteTransaction } = useFinance();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const categoryTotals = useMemo(() => {
    const totals = {};
    transactions.filter((item) => item.type === "expense").forEach((item) => {
      totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
    });
    return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [transactions]);

  const filtered = useMemo(() => transactions.filter((item) => {
    const matchesFilter = filter === "All" || item.type === filter.toLowerCase();
    const haystack = `${item.title} ${item.category}`.toLowerCase();
    return matchesFilter && haystack.includes(query.toLowerCase());
  }), [transactions, filter, query]);

  const maxCategory = Math.max(...categoryTotals.map(([, amount]) => amount), 1);

  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-5">
      <article className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)] lg:col-span-2">
        <h2 className="font-semibold text-[#1E293B]">Category Breakdown</h2>
        <div className="mt-5 space-y-4">
          {categoryTotals.length ? categoryTotals.map(([category, amount]) => (
            <div key={category}>
              <div className="mb-1.5 flex justify-between text-sm"><span className="text-[#64748B]">{category}</span><span className="tabular-nums text-[#1E293B]">{formatPKR(amount)}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-[#D1FAE5]"><div className="h-full rounded-full bg-[#102A43]" style={{ width: `${amount / maxCategory * 100}%` }} /></div>
            </div>
          )) : <p className="text-sm text-[#64748B]">No expenses in this month.</p>}
        </div>
      </article>

      <article className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)] lg:col-span-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold text-[#1E293B]">Transaction History</h2>
          <div className="relative"><Search size={15} className="absolute left-3 top-2.5 text-[#64748B]" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="rounded-md border border-[#E2E8F0] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#102A43]" /></div>
        </div>
        <div className="mt-4 flex gap-2">
          {["All", "Income", "Expense"].map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${filter === item ? "bg-[#D1FAE5] text-[#102A43]" : "text-[#64748B]"}`}>{item}</button>)}
        </div>
        <div className="mt-3 divide-y divide-[#E2E8F0]">
          {filtered.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[#1E293B]">{item.title}</p><p className="mt-0.5 text-xs text-[#64748B]">{item.category} · {item.date}</p></div>
              <span className={`text-sm font-semibold tabular-nums ${item.type === "income" ? "text-[#10B981]" : "text-[#E11D48]"}`}>{item.type === "income" ? "+" : "-"}{formatPKR(item.amount)}</span>
              <button aria-label={`Delete ${item.title}`} onClick={() => deleteTransaction(item.id)} className="rounded p-1.5 text-[#64748B] hover:bg-[#FFE4E6] hover:text-[#E11D48]"><Trash2 size={16} /></button>
            </div>
          ))}
          {!filtered.length && <p className="py-8 text-center text-sm text-[#64748B]">No transactions match your filters.</p>}
        </div>
      </article>
    </section>
  );
}
