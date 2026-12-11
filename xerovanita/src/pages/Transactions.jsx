import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Pencil, Search, Trash2, X } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

const categories = ["Food & Dining", "Transport", "Education", "Bills & Utilities", "Personal & Health", "Salary / Freelance", "Shopping", "Other"];
const cardClass = "rounded-xl border-[1.5px] border-[#E2E8F0] bg-white shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]";

export default function Transactions() {
  const { data, user, deleteTransaction, updateTransaction } = useFinance();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [month, setMonth] = useState("all");
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState(null);

  const months = useMemo(() => [...new Set((data.transactions || []).map((item) => item.date?.slice(0, 7)).filter(Boolean))].sort().reverse(), [data.transactions]);
  const filtered = useMemo(() => (data.transactions || []).filter((item) => {
    const matchesText = `${item.title} ${item.category} ${item.note || ""}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (type === "all" || item.type === type) && (month === "all" || item.date?.startsWith(month)) && (category === "all" || item.category === category);
  }), [data.transactions, query, type, month, category]);
  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header><p className="text-sm text-[#64748B]">Ledger</p><h1 className="mt-1 text-2xl font-semibold text-[#1E293B]">Transactions</h1></header>
      <section className={`${cardClass} mt-6 p-5`}>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_150px_150px_170px]">
          <label className="relative"><Search size={16} className="absolute left-3 top-3 text-[#64748B]" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, category or note" className="w-full rounded-lg border-[1.5px] border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#102A43]" /></label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border-[1.5px] border-[#E2E8F0] bg-white px-3 py-2.5 text-sm outline-none"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border-[1.5px] border-[#E2E8F0] bg-white px-3 py-2.5 text-sm outline-none"><option value="all">All months</option>{months.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border-[1.5px] border-[#E2E8F0] bg-white px-3 py-2.5 text-sm outline-none"><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        </div>
      </section>

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        <div className="hidden grid-cols-[minmax(180px,1fr)_150px_130px_130px_80px] border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[#64748B] md:grid"><span>Entry</span><span>Category</span><span>Date & time</span><span>Amount</span><span className="text-right">Actions</span></div>
        <div className="divide-y divide-[#E2E8F0]">
          {filtered.map((item) => (
            <div key={item.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(180px,1fr)_150px_130px_130px_80px] md:items-center">
              <div><p className="font-medium text-[#1E293B]">{item.title}</p>{item.note && <p className="mt-1 truncate text-xs text-[#64748B]">{item.note}</p>}</div>
              <span className="text-sm text-[#64748B]">{item.category}</span>
              <div><p className="text-sm text-[#64748B]">{item.date}</p>{item.time && <p className="text-xs text-[#64748B]">{item.time}</p>}</div>
              <span className={`text-sm font-semibold tabular-nums ${item.type === "income" ? "text-[#10B981]" : "text-[#E11D48]"}`}>{item.type === "income" ? "+" : "-"}{formatPKR(item.amount)}</span>
              <div className="flex justify-end gap-1"><button onClick={() => setEditing({ ...item })} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-[#64748B] hover:bg-[#D1FAE5] hover:text-[#102A43]"><Pencil size={16} /></button><button onClick={() => deleteTransaction(item.id)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-[#64748B] hover:bg-[#FFE4E6] hover:text-[#E11D48]"><Trash2 size={16} /></button></div>
            </div>
          ))}
          {!filtered.length && <p className="px-5 py-12 text-center text-sm text-[#64748B]">No transactions match these filters.</p>}
        </div>
      </section>

      {editing && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#1E293B]/20 px-4" role="dialog" aria-modal="true">
          <form onSubmit={(event) => { event.preventDefault(); updateTransaction(editing.id, { title: editing.title, amount: Number(editing.amount), category: editing.category, date: editing.date, time: editing.time, note: editing.note, type: editing.type }); setEditing(null); }} className="w-full max-w-lg rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-6 shadow-[0_20px_60px_-20px_rgba(16,78,99,0.25)]">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-[#1E293B]">Edit transaction</h2><button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-[#64748B]"><X size={18} /></button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-[#64748B] sm:col-span-2">Title<input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]" /></label>
              <label className="text-sm text-[#64748B]">Amount<input required min="1" type="number" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]" /></label>
              <label className="text-sm text-[#64748B]">Type<select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none"><option value="expense">Expense</option><option value="income">Income</option></select></label>
              <label className="text-sm text-[#64748B]">Category<select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none">{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="text-sm text-[#64748B]">Date<input required type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none" /></label>
              <label className="text-sm text-[#64748B]">Time<input type="time" value={editing.time || ""} onChange={(e) => setEditing({ ...editing, time: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none" /></label>
              <label className="text-sm text-[#64748B] sm:col-span-2">Note<input value={editing.note || ""} onChange={(e) => setEditing({ ...editing, note: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]" /></label>
            </div>
            <button type="submit" className="mt-5 w-full rounded-lg bg-[#102A43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164E63]">Save changes</button>
          </form>
        </div>
      )}
    </main>
  );
}
