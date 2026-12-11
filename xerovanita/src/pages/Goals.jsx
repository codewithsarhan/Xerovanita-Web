import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import GoalCard from "../components/GoalCard";
import { formatPKR } from "../utils/formatters";

export default function Goals() {
  const { data, user, addGoal } = useFinance();
  const [form, setForm] = useState({ title: "", category: "Tech & Study", targetAmount: "", savedAmount: "", monthlyContribution: "", deadline: "" });
  const [error, setError] = useState("");

  const preview = useMemo(() => {
    const target = Number(form.targetAmount) || 0;
    const saved = Number(form.savedAmount) || 0;
    const monthly = Number(form.monthlyContribution) || 0;
    const remaining = Math.max(target - saved, 0);
    const months = remaining <= 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;
    const date = months === null ? null : (() => {
      const next = new Date();
      next.setMonth(next.getMonth() + months);
      return new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" }).format(next);
    })();
    return { remaining, months, date };
  }, [form]);
  if (!user) return <Navigate to="/login" replace />;

  const submit = (event) => {
    event.preventDefault();
    if (!form.title.trim() || Number(form.targetAmount) <= 0) { setError("Add a title and target amount."); return; }
    if (Number(form.savedAmount) < 0 || Number(form.monthlyContribution) < 0) { setError("Amounts cannot be negative."); return; }
    addGoal({ title: form.title.trim(), category: form.category, targetAmount: Number(form.targetAmount), savedAmount: Number(form.savedAmount) || 0, monthlyContribution: Number(form.monthlyContribution) || 0, deadline: form.deadline });
    setForm({ title: "", category: "Tech & Study", targetAmount: "", savedAmount: "", monthlyContribution: "", deadline: "" });
    setError("");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6"><p className="text-sm text-[#64748B]">Milestones</p><h1 className="mt-1 text-2xl font-semibold text-[#1E293B]">Your goals</h1></div>
      <section className="grid gap-6 rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)] lg:grid-cols-2">
        <form onSubmit={submit}>
          <h2 className="font-semibold text-[#1E293B]">Create New Goal</h2>
          {error && <p className="mt-3 rounded-md border border-[#FECDD3] bg-[#FFE4E6] px-3 py-2 text-sm text-[#E11D48]">{error}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-[#64748B] sm:col-span-2">Goal Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2.5 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>
            <label className="block text-sm text-[#64748B]">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]"><option>Tech & Study</option><option>Travel</option><option>Home</option><option>Vehicle</option><option>Emergency Fund</option><option>Education</option><option>Other</option></select></label>
            <label className="block text-sm text-[#64748B]">Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#102A43]" /></label>
            {[
              ["targetAmount", "Target Amount (PKR)"],
              ["savedAmount", "Already Saved (PKR)"],
              ["monthlyContribution", "Monthly Contribution (PKR)"],
            ].map(([key, label]) => <label key={key} className="block text-sm text-[#64748B]">{label}<input type="number" min="0" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2.5 text-[#1E293B] outline-none focus:border-[#102A43]" /></label>)}
          </div>
          <button type="submit" className="mt-4 rounded-md bg-[#102A43] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#164E63]">Create Goal</button>
        </form>
        <aside className="rounded-lg bg-[#F8FAFC] p-5">
          <p className="text-sm text-[#64748B]">Live timeline preview</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-[#1E293B]">{preview.remaining ? formatPKR(preview.remaining) : "PKR 0"} remaining</p>
          <div className="mt-4 border-t border-[#E2E8F0] pt-4">
            {preview.months === 0 ? <p className="text-sm font-medium text-[#10B981]">Goal already achieved</p> : preview.months === null ? <p className="text-sm text-[#64748B]">Add a monthly contribution to estimate completion.</p> : <p className="text-sm text-[#64748B]">About <span className="font-semibold text-[#1E293B]">{preview.months} months</span> remaining · <span className="font-semibold text-[#1E293B]">{preview.date}</span></p>}
          </div>
        </aside>
      </section>
      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {data.goals.map((goal) => <GoalCard key={goal.id} goal={goal} />)}
        {!data.goals.length && <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B] md:col-span-2">Create your first goal to start tracking progress.</div>}
      </section>
    </main>
  );
}
