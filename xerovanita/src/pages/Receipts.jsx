import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Pencil, Search, Trash2, X } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";
import { useToast } from "../components/ToastProvider";

const incomeCategories = ["Salary", "Freelancing", "Business Profit", "Bonus", "Investment Return", "Gift / Allowance", "Other Income"];
const expenseCategories = ["Food & Dining", "Clothes & Apparel", "Transport & Fuel", "Bills & Utilities", "Education", "Health & Medical", "Shopping", "Subscriptions", "Other Expense"];
const inputClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

export default function Receipts() {
  const { data, user, deleteTransaction, updateTransaction, updateSavingsEntry, deleteSavingsEntry } = useFinance();
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [range, setRange] = useState("all");
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState(null);
  const [editingSaving, setEditingSaving] = useState(null);
  const [error, setError] = useState("");

  const transactionTime = (item) => {
    if (item.createdAt?.toDate) return item.createdAt.toDate();
    if (item.createdAt?.seconds) return new Date(item.createdAt.seconds * 1000);
    if (item.date) return new Date(`${item.date}T${item.time || "00:00"}:00`);
    return null;
  };
  const filtered = useMemo(() => (data.transactions || []).filter((item) => {
    const matchesText = `${item.title} ${item.place || ""} ${item.category} ${item.note || ""}`.toLowerCase().includes(query.toLowerCase());
    const transactionDate = transactionTime(item);
    const now = new Date();
    let inRange = true;
    if (range === "24h" && transactionDate) inRange = now.getTime() - transactionDate.getTime() <= 24 * 60 * 60 * 1000;
    if (range === "today" && transactionDate) inRange = transactionDate.toDateString() === now.toDateString();
    if (range === "7d" && transactionDate) inRange = now.getTime() - transactionDate.getTime() <= 7 * 24 * 60 * 60 * 1000;
    if (range === "month" && transactionDate) inRange = transactionDate.getFullYear() === now.getFullYear() && transactionDate.getMonth() === now.getMonth();
    return matchesText && (type === "all" || item.type === type) && inRange && (category === "all" || item.category === category);
  }), [data.transactions, query, type, range, category]);
  if (!user) return <Navigate to="/login" replace />;

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editing.amount || Number(editing.amount) <= 0 || (editing.type === "expense" ? !(editing.place || editing.title)?.trim() : !editing.category)) {
      setError("Enter valid transaction details.");
      return;
    }
    const saved = await updateTransaction(editing.id, {
      title: editing.type === "expense" ? (editing.place || editing.title).trim() : editing.category,
      place: editing.type === "expense" ? (editing.place || editing.title).trim() : "",
      amount: Number(editing.amount),
      category: editing.category,
      date: editing.date,
      time: editing.time,
      note: editing.note,
      type: editing.type,
    });
    if (!saved?.ok) {
      setError(saved?.error || "Unable to save changes.");
      showToast(saved?.error || "Unable to save changes.", { type: "error" });
      return;
    }
    setEditing(null);
    setError("");
    showToast("Receipt updated successfully.");
  };

  const saveSavingsEdit = async (event) => {
    event.preventDefault();
    if (!editingSaving) return;
    if (Number(editingSaving.amount) <= 0) {
      setError("Enter a valid savings amount.");
      return;
    }
    const saved = await updateSavingsEntry(editingSaving.id, {
      amount: Number(editingSaving.amount),
      note: editingSaving.note,
      date: editingSaving.date,
    });
    if (!saved?.ok) {
      setError(saved?.error || "Unable to save savings changes.");
      showToast(saved?.error || "Unable to save savings changes.", { type: "error" });
      return;
    }
    setEditingSaving(null);
    setError("");
    showToast("Savings receipt updated.");
  };

  const removeTransaction = async (item) => {
    if (!window.confirm(`Delete ${item.title || "this receipt"}?`)) return;
    const result = await deleteTransaction(item.id);
    result?.ok
      ? showToast("Receipt deleted.")
      : showToast(result?.error || "Unable to delete receipt.", { type: "error" });
  };

  const removeSavingsEntry = async (item) => {
    if (!window.confirm("Delete this savings receipt?")) return;
    const result = await deleteSavingsEntry(item.id);
    result?.ok
      ? showToast("Savings receipt deleted.")
      : showToast(result?.error || "Unable to delete savings receipt.", { type: "error" });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Complete ledger</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Receipts</h1></header>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_150px_150px_170px]">
          <label className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search entries" className="h-10 w-full rounded-lg border border-slate-300 bg-slate-100 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" /></label>
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
          <select value={range} onChange={(e) => setRange(e.target.value)} className={inputClass}><option value="24h">Recent Hours (Last 24h)</option><option value="today">Today</option><option value="7d">Last 7 Days</option><option value="month">This Month</option><option value="all">All Time</option></select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}><option value="all">All categories</option>{[...new Set([...incomeCategories, ...expenseCategories])].map((item) => <option key={item}>{item}</option>)}</select>
        </div>
      </section>

      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="hidden grid-cols-[minmax(180px,1fr)_150px_130px_130px_80px] border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-medium uppercase tracking-wider text-slate-500 md:grid">
          <span>Entry</span><span>Category</span><span>Date & time</span><span>Amount</span><span className="text-right">Actions</span>
        </div>
        <div className="divide-y divide-slate-100">
          {filtered.map((item) => (
            <div key={item.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(180px,1fr)_150px_130px_130px_80px] md:items-center">
              <div><p className="text-sm font-medium text-slate-900">{item.type === "expense" ? (item.place || item.title) : (item.title || item.category)}</p>{item.note && <p className="mt-1 truncate text-xs text-slate-500">{item.note}</p>}</div>
              <span className="text-sm text-slate-600">{item.category}</span>
              <div><p className="text-sm text-slate-600">{item.date}</p>{item.time && <p className="text-xs text-slate-500">{item.time}</p>}</div>
              <span className={`text-sm font-semibold tabular-nums ${item.type === "income" ? "text-[#059669]" : "text-[#DC2626]"}`}>{item.type === "income" ? "+" : "-"}{formatPKR(item.amount)}</span>
              <div className="flex justify-end gap-1">
                <button onClick={() => { setEditing({ ...item }); setError(""); }} aria-label={`Edit ${item.title}`} className="grid h-9 w-9 place-items-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => removeTransaction(item)} aria-label={`Delete ${item.title}`} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-[#FEF2F2] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          {!filtered.length && <p className="px-5 py-12 text-center text-sm text-slate-500">No transactions match these filters.</p>}
        </div>
      </section>

      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">Savings receipts</h2>
        </div>
        <div className="divide-y divide-slate-100 px-5">
          {(data.savings || []).filter((item) => item.type === "add" || item.type === "withdraw").map((item) => (
            <div key={item.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_130px_130px_80px] sm:items-center">
              <div><p className="text-sm font-medium text-slate-900">{item.note || "Savings update"}</p><p className="mt-1 text-xs text-slate-600">{item.date}</p></div>
              <span className="text-sm text-slate-600">{item.type === "withdraw" ? "Withdrawn" : "Added"}</span>
              <span className={`text-sm font-semibold tabular-nums ${item.type === "withdraw" ? "text-[#DC2626]" : "text-[#059669]"}`}>{item.type === "withdraw" ? "-" : "+"}{formatPKR(item.amount)}</span>
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => { setEditingSaving({ ...item }); setError(""); }} aria-label="Edit savings receipt" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => removeSavingsEntry(item)} aria-label="Delete savings receipt" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-[#FEF2F2] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          {!(data.savings || []).some((item) => item.type === "add" || item.type === "withdraw") && (
            <p className="py-10 text-center text-sm text-slate-600">No savings receipts yet.</p>
          )}
        </div>
      </section>

      {editing && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/20 px-4" role="dialog" aria-modal="true">
          <form onSubmit={saveEdit} className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Edit transaction</h2><button type="button" onClick={() => setEditing(null)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600"><X className="h-4 w-4" /></button></div>
            {error && <p className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">{editing.type === "expense" ? "Where spent / merchant or place" : "Income source"}<input required value={editing.type === "expense" ? (editing.place || editing.title) : editing.category} onChange={(e) => setEditing(editing.type === "expense" ? { ...editing, place: e.target.value, title: e.target.value } : { ...editing, category: e.target.value, title: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-slate-700">Amount<input required min="1" type="number" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-slate-700">Type<select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })} className={`${inputClass} mt-1.5`}><option value="expense">Expense</option><option value="income">Income</option></select></label>
              <label className="text-sm font-medium text-slate-700">Category<select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={`${inputClass} mt-1.5`}>{(editing.type === "income" ? incomeCategories : expenseCategories).map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="text-sm font-medium text-slate-700">Date<input required type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Note<input value={editing.note || ""} onChange={(e) => setEditing({ ...editing, note: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
            </div>
            <button type="submit" className="mt-5 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]">Save changes</button>
          </form>
        </div>
      )}
      {editingSaving && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/20 px-4" role="dialog" aria-modal="true">
          <form onSubmit={saveSavingsEdit} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Edit savings receipt</h2><button type="button" onClick={() => setEditingSaving(null)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600"><X className="h-4 w-4" /></button></div>
            {error && <p className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}
            <div className="mt-5 grid gap-3">
              <label className="text-sm font-medium text-slate-700">Amount (PKR)<input required min="0.01" step="0.01" type="number" value={editingSaving.amount} onChange={(e) => setEditingSaving({ ...editingSaving, amount: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-slate-700">Note<input value={editingSaving.note || ""} onChange={(e) => setEditingSaving({ ...editingSaving, note: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-slate-700">Date<input required type="date" value={editingSaving.date || ""} onChange={(e) => setEditingSaving({ ...editingSaving, date: e.target.value })} className={`${inputClass} mt-1.5`} /></label>
            </div>
            <button type="submit" className="mt-5 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]">Save changes</button>
          </form>
        </div>
      )}
    </main>
  );
}
