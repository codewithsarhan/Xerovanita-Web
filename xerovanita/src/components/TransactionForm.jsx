import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { todayISO } from "../utils/formatters";
import { useToast } from "./ToastProvider";

const incomeCategories = ["Salary", "Freelancing", "Business Profit", "Bonus", "Investment Return", "Gift / Allowance", "Other Income"];
const expenseCategories = ["Food & Dining", "Clothes & Apparel", "Transport & Fuel", "Bills & Utilities", "Education", "Health & Medical", "Shopping", "Subscriptions", "Other Expense"];
const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-200 placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

export default function TransactionForm() {
  const { addTransaction } = useFinance();
  const { showToast } = useToast();
  const [type, setType] = useState("expense");
  const [form, setForm] = useState({ amount: "", category: expenseCategories[0], place: "", date: todayISO(), time: new Date().toTimeString().slice(0, 5), note: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const switchType = (nextType) => {
    setType(nextType);
    setError("");
    setForm((current) => ({
      ...current,
      category: nextType === "income" ? incomeCategories[0] : expenseCategories[0],
      place: "",
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busyRef.current) return;
    setError("");
    if (!form.amount || Number(form.amount) <= 0) return setError("Enter a valid amount.");
    if (type === "expense" && !form.place.trim()) return setError("Enter where the money was spent.");
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await addTransaction({
        type,
        amount: Number(form.amount),
        title: type === "income" ? form.category : form.place.trim(),
        category: form.category,
        place: type === "expense" ? form.place.trim() : "",
        date: form.date,
        time: form.time,
        note: form.note.trim(),
      });
      if (!saved?.ok) {
        setError(saved?.error || "Unable to save this entry.");
        return;
      }
      setForm({ amount: "", category: type === "income" ? incomeCategories[0] : expenseCategories[0], place: "", date: todayISO(), time: new Date().toTimeString().slice(0, 5), note: "" });
      showToast(type === "income" ? "Income receipt saved." : "Expense receipt saved.", {
        actionLabel: "View receipts",
        actionTo: "/receipts",
      });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <section className="min-h-[520px] rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:border-slate-300 hover:shadow-md">
      <h2 className="text-lg font-bold text-slate-900">{type === "income" ? "Add income" : "Add expense"}</h2>
      <div className="relative mt-4 flex h-10 rounded-xl bg-slate-100 p-1">
        <span className={`absolute left-1 bottom-1 top-1 w-[calc(50%-6px)] rounded-lg border shadow-sm transition-transform duration-200 ease-out ${type === "income" ? "translate-x-0 border-[#A7F3D0] bg-[#ECFDF5]" : "translate-x-[100%] border-[#FECACA] bg-[#FEF2F2]"}`} />
        <button type="button" onClick={() => switchType("income")} className={`relative z-10 w-1/2 rounded-lg text-sm font-medium transition-opacity duration-150 ease-out ${type === "income" ? "text-[#059669]" : "text-slate-600"}`}>Add Income</button>
        <button type="button" onClick={() => switchType("expense")} className={`relative z-10 w-1/2 rounded-lg text-sm font-medium transition-opacity duration-150 ease-out ${type === "expense" ? "text-[#DC2626]" : "text-slate-600"}`}>Add Expense</button>
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3 transition-opacity duration-150 ease-out">
        {error && <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}
        <label className="block text-sm font-medium text-slate-700">Amount (PKR)<input required min="1" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputClass} /></label>
        {type === "income" ? (
          <label className="block text-sm font-medium text-slate-700">Income source<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>{incomeCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
        ) : (
          <>
            <label className="block text-sm font-medium text-slate-700">Where spent / merchant or place<input required value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} placeholder="e.g. Imtiaz Super Market" className={inputClass} /></label>
            <label className="block text-sm font-medium text-slate-700">Expense category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>{expenseCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
          </>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Time<input required type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={inputClass} /></label>
        </div>
        <label className="block text-sm font-medium text-slate-700">Optional note<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputClass} /></label>
        <button type="submit" disabled={busy} className={`h-10 rounded-lg px-4 text-sm font-medium text-white transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${type === "income" ? "bg-[#059669] hover:bg-emerald-700" : "bg-[#DC2626] hover:bg-red-700"}`}><span className="flex items-center gap-2"><Plus className="h-4 w-4" />{busy ? "Saving..." : type === "income" ? "Add income" : "Add expense"}</span></button>
      </form>
    </section>
  );
}
