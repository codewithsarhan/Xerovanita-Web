import { useState } from "react";
import { Plus } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { todayISO } from "../utils/formatters";

const categories = ["Food & Dining", "Transport", "Education", "Bills & Utilities", "Personal & Health", "Salary / Freelance", "Shopping", "Other"];

export default function TransactionForm() {
  const { addTransaction } = useFinance();
  const [type, setType] = useState("expense");
  const [form, setForm] = useState({ amount: "", title: "", category: categories[0], date: todayISO(), time: new Date().toTimeString().slice(0, 5), note: "" });
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (!form.amount || Number(form.amount) <= 0 || !form.title.trim()) {
      setError("Enter a title and a valid amount.");
      return;
    }
    addTransaction({ type, amount: Number(form.amount), title: form.title.trim(), category: form.category, date: form.date, time: form.time, note: form.note.trim() });
    setForm({ amount: "", title: "", category: categories[0], date: todayISO(), time: new Date().toTimeString().slice(0, 5), note: "" });
    setError("");
  };

  return (
    <section className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]">
      <h2 className="font-semibold text-[#1E293B]">Add Entry</h2>
      <div className="mt-4 grid grid-cols-2 rounded-md bg-[#F8FAFC] p-1">
        {["expense", "income"].map((item) => (
          <button key={item} type="button" onClick={() => setType(item)} className={`rounded px-3 py-2 text-sm capitalize ${type === item ? "bg-white text-[#102A43]" : "text-[#64748B]"}`}>{item}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3">
        {error && <p className="rounded-md border border-[#FECDD3] bg-[#FFE4E6] px-3 py-2 text-sm text-[#E11D48]">{error}</p>}
        <label className="block text-sm text-[#64748B]">Amount (PKR)<input required min="1" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
        <label className="block text-sm text-[#64748B]">Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
        <label className="block text-sm text-[#64748B]">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label className="block text-sm text-[#64748B]">Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
        <label className="block text-sm text-[#64748B]">Time<input required type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
        <label className="block text-sm text-[#64748B]">Note<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional detail" className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
        <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-md bg-[#102A43] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#164E63]"><Plus size={16} />Add Entry</button>
      </form>
    </section>
  );
}
