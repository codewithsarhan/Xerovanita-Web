import { useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function TransactionList({ transactions }) {
  const { deleteTransaction } = useFinance();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => transactions.filter((item) => {
    const matchesFilter = filter === "All" || item.type === filter.toLowerCase();
    const haystack = `${item.title} ${item.category} ${item.note || ""}`.toLowerCase();
    return matchesFilter && haystack.includes(query.toLowerCase());
  }), [transactions, filter, query]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-slate-900">Live receipts</h2>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" strokeWidth={2} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search entries" className="h-10 w-full rounded-lg border border-slate-300 bg-slate-100 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
        </div>
      </div>
      <div className="flex gap-2 px-5 pt-4">
        {["All", "Income", "Expense"].map((item) => (
          <button key={item} onClick={() => setFilter(item)} className={`h-9 rounded-lg border px-3 text-xs font-medium transition-all duration-150 ${filter === item ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]" : "border-slate-200 bg-white text-slate-600"}`}>{item}</button>
        ))}
      </div>
      <div className="divide-y divide-slate-100 px-5">
        {filtered.slice(0, 8).map((item) => (
          <div key={item.id} className="flex items-center gap-3 py-3">
            <div className={`h-2 w-2 flex-none rounded-full ${item.type === "income" ? "bg-[#059669]" : "bg-[#DC2626]"}`} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{item.type === "expense" ? (item.place || item.title) : (item.title || item.category)}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{item.category}</span>
                <p className="text-xs text-slate-500">{item.date}{item.time ? ` · ${item.time}` : ""}</p>
              </div>
            </div>
            <span className={`text-sm font-semibold tabular-nums ${item.type === "income" ? "text-[#059669]" : "text-[#DC2626]"}`}>{item.type === "income" ? "+" : "-"}{formatPKR(item.amount)}</span>
            <button aria-label={`Delete ${item.title}`} onClick={() => deleteTransaction(item.id)} className="grid h-9 w-9 flex-none place-items-center rounded-lg text-slate-500 transition-all duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" strokeWidth={2} /></button>
          </div>
        ))}
        {!filtered.length && <p className="py-10 text-center text-sm text-slate-500">No transactions match your filters.</p>}
      </div>
    </section>
  );
}
