import { useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import GoalCard from "../components/GoalCard";
import { formatPKR } from "../utils/formatters";
import { useToast } from "../components/ToastProvider";

const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

export default function Goals() {
  const { data, user, addGoal } = useFinance();
  const { showToast } = useToast();
  const [form, setForm] = useState({ title: "", category: "Tech & Study", targetAmount: "", savedAmount: "", monthlyContribution: "", deadline: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const preview = useMemo(() => {
    const target = Number(form.targetAmount) || 0;
    const saved = Number(form.savedAmount) || 0;
    const monthly = Number(form.monthlyContribution) || 0;
    const remaining = Math.max(target - saved, 0);
    const months = remaining <= 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;
    const date = months === null ? null : (() => { const next = new Date(); next.setMonth(next.getMonth() + months); return new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" }).format(next); })();
    return { remaining, months, date };
  }, [form]);
  if (!user) return <Navigate to="/login" replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (busyRef.current) return;
    setError("");
    if (!form.title.trim() || Number(form.targetAmount) <= 0) return setError("Add a title and target amount.");
    if (Number(form.savedAmount) < 0 || Number(form.monthlyContribution) < 0) return setError("Amounts cannot be negative.");
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await addGoal({ title: form.title.trim(), category: form.category, targetAmount: Number(form.targetAmount), savedAmount: Number(form.savedAmount) || 0, monthlyContribution: Number(form.monthlyContribution) || 0, deadline: form.deadline });
      if (!saved?.ok) {
        setError(saved?.error || "Unable to save goal.");
        return;
      }
      setForm({ title: "", category: "Tech & Study", targetAmount: "", savedAmount: "", monthlyContribution: "", deadline: "" });
      showToast("Your goal was saved successfully.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Milestones</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Goal Intelligence</h1></div>
      <section className="grid gap-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:grid-cols-12">
        <form onSubmit={submit} className="lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Create goal</h2>
          {error && <p className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Goal title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} /></label>
            <label className="block text-sm font-medium text-slate-700">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}><option>Tech & Study</option><option>Travel</option><option>Home</option><option>Vehicle</option><option>Emergency Fund</option><option>Education</option><option>Other</option></select></label>
            <label className="block text-sm font-medium text-slate-700">Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={inputClass} /></label>
            {[["targetAmount", "Target amount (PKR)"], ["savedAmount", "Already saved (PKR)"], ["monthlyContribution", "Monthly contribution (PKR)"]].map(([key, label]) => <label key={key} className="block text-sm font-medium text-slate-700">{label}<input type="number" min="0" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputClass} /></label>)}
          </div>
          <button type="submit" disabled={busy} className="mt-4 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-150 hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Saving..." : "Create goal"}</button>
        </form>
        <aside className="rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] p-5 lg:col-span-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#7C3AED]">Live timeline</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{preview.remaining ? formatPKR(preview.remaining) : "PKR 0"} remaining</p>
          <div className="mt-4 border-t border-[#DDD6FE] pt-4">
            {preview.months === 0 ? <p className="text-sm font-medium text-[#059669]">Goal already achieved</p> : preview.months === null ? <p className="text-sm text-slate-600">Add a monthly contribution to estimate completion.</p> : <p className="text-sm text-slate-600">About <span className="font-semibold text-slate-900">{preview.months} months</span> remaining · <span className="font-semibold text-slate-900">{preview.date}</span></p>}
          </div>
        </aside>
      </section>
      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {data.goals.map((goal) => <GoalCard key={goal.id} goal={goal} />)}
        {!data.goals.length && <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 md:col-span-2">Create your first goal to start tracking progress.</div>}
      </section>
    </main>
  );
}
