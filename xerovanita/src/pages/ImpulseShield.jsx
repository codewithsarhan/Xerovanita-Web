import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { ShieldCheck, Timer, TrendingUp } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { useImpulseShield } from "../hooks/useImpulseShield";
import { approveImpulseItem, createImpulseItem, skipImpulseItem } from "../services/financeActions";
import { formatPKR } from "../utils/formatters";

const categories = ["Food & Dining", "Clothes & Apparel", "Transport & Fuel", "Bills & Utilities", "Education", "Health & Medical", "Shopping", "Subscriptions", "Other Expense"];
const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-300 ease-out placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

function Countdown({ unlockAt }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);
  const remaining = Math.max(0, Number(unlockAt || 0) - now);
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return <span className="tabular-nums">{[hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":")}</span>;
}

export default function ImpulseShield() {
  const { data, user, loading } = useFinance();
  const { coolingItems, totalSaved, itemsResisted } = useImpulseShield();
  const [form, setForm] = useState({ itemName: "", price: "", category: "Shopping", linkedGoalId: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  const impact = useMemo(() => {
    const price = Number(form.price) || 0;
    const goal = (data.goals || []).find((item) => item.id === form.linkedGoalId);
    let monthlyPace = goal ? Number(goal.monthlyContribution || 0) : 0;
    if (goal && monthlyPace <= 0 && goal.deadline) {
      const remaining = Math.max(Number(goal.targetAmount || 0) - Number(goal.savedAmount || 0), 0);
      const deadline = new Date(`${goal.deadline}T12:00:00`);
      const months = Math.ceil(Math.max(deadline - new Date(), 0) / (1000 * 60 * 60 * 24 * 30));
      monthlyPace = months > 0 ? remaining / months : Number(goal.targetAmount || 0) * 0.1;
    }
    if (goal && monthlyPace <= 0) monthlyPace = Number(goal.targetAmount || 0) * 0.1;
    const delayMonths = monthlyPace > 0 ? price / monthlyPace : 0;
    return {
      goal,
      monthlyPace,
      delayDays: Math.round(delayMonths * 30),
      delayMonths,
      fv5: price * Math.pow(1.10, 5),
      fv10: price * Math.pow(1.10, 10),
    };
  }, [form.price, form.linkedGoalId, data.goals]);

  if (!user) return <Navigate to="/login" replace />;

  const showNotice = (message) => {
    setNotice(message);
    setError("");
    window.setTimeout(() => setNotice(""), 2600);
  };
  const showError = (message) => {
    setError(message);
    setNotice("");
  };

  const lockItem = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.itemName.trim() || Number(form.price) <= 0) return showError("Enter an item name and valid price.");
    if (!form.linkedGoalId) return showError("Link this purchase to a goal.");
    const goal = (data.goals || []).find((item) => item.id === form.linkedGoalId);
    const saved = await createImpulseItem({
      ...form,
      price: Number(form.price),
      linkedGoalName: goal?.title || "",
      impactSnapshot: {
        delayMonths: impact.delayMonths,
        futureValue5Years: impact.fv5,
        futureValue10Years: impact.fv10,
      },
    });
    if (!saved?.ok) return showError(saved.error || "Unable to lock this item.");
    setForm({ itemName: "", price: "", category: "Shopping", linkedGoalId: "" });
    showNotice("Item locked in the 24-hour vault.");
  };

  const approve = async (item, buyAnyway = false) => {
    if (buyAnyway && !window.confirm("Buy this item now anyway? The 24-hour cooling period will be skipped.")) return;
    if (!buyAnyway && now < Number(item.unlockAt || 0)) return showError("This item is still cooling.");
    const saved = await approveImpulseItem(item);
    saved?.ok ? showNotice("Purchase approved and expense recorded.") : showError(saved?.error || "Unable to approve purchase.");
  };

  const skip = async (item) => {
    const saved = await skipImpulseItem(item);
    saved?.ok ? showNotice("Savings transferred to your linked goal.") : showError(saved?.error || "Unable to fund goal.");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Opportunity cost</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Impulse Shield</h1></header>
      {notice && <p className="fixed right-4 top-20 z-[70] rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#059669] shadow-lg">{notice}</p>}
      {error && <p className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}

      <section className="mt-6 grid gap-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:grid-cols-12">
        <form onSubmit={lockItem} className="lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Cooling-off purchase check</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Item name<input value={form.itemName} onChange={(event) => setForm({ ...form, itemName: event.target.value })} className={inputClass} /></label>
            <label className="text-sm font-medium text-slate-700">Price (PKR)<input type="number" min="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className={inputClass} /></label>
            <label className="text-sm font-medium text-slate-700">Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={inputClass}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-sm font-medium text-slate-700">Linked goal<select value={form.linkedGoalId} onChange={(event) => setForm({ ...form, linkedGoalId: event.target.value })} className={inputClass}><option value="">Select goal</option>{(data.goals || []).map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label>
          </div>
          <button type="submit" className="mt-4 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#1D4ED8] hover:shadow-md">Lock in 24h Vault</button>
        </form>
        <aside className="rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] p-5 lg:col-span-5">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#7C3AED]"><TrendingUp className="h-4 w-4" />Live opportunity cost</p>
          <p className="mt-4 text-2xl font-semibold tabular-nums text-slate-900">{impact.delayDays > 0 ? `${impact.delayMonths.toFixed(1)} months` : "Select a goal"}</p>
          <p className="mt-1 text-sm text-slate-600">{impact.delayDays > 0 ? `Approximately ${impact.delayDays} days of goal delay` : "Goal delay will appear here"}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#DDD6FE] pt-4">
            <div><p className="text-xs text-slate-500">Future value · 5 years</p><p className="mt-1 font-semibold tabular-nums text-slate-900">{formatPKR(impact.fv5)}</p></div>
            <div><p className="text-xs text-slate-500">Future value · 10 years</p><p className="mt-1 font-semibold tabular-nums text-slate-900">{formatPKR(impact.fv10)}</p></div>
          </div>
        </aside>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"><p className="text-xs font-medium uppercase tracking-wider text-[#059669]">Total Impulse Money Saved</p><p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{formatPKR(totalSaved)}</p></article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Items Resisted</p><p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{itemsResisted}</p></article>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold text-slate-900">24-hour vault</h2>
        {loading ? <div className="mt-3 h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-100" /> : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {coolingItems.map((item) => {
              const ready = now >= Number(item.unlockAt || 0);
              return (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{item.itemName}</h3><p className="mt-1 text-sm text-slate-500">{item.category} · {formatPKR(item.price)}</p></div><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#EFF6FF] text-[#2563EB]"><ShieldCheck className="h-4 w-4" /></span></div>
                  <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700"><Timer className="h-4 w-4" /><Countdown unlockAt={item.unlockAt} /></p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" disabled={!ready} onClick={() => approve(item)} className="h-9 rounded-lg bg-[#2563EB] px-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">Approve &amp; Buy</button>
                    <button type="button" onClick={() => approve(item, true)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700">Buy Now Anyway</button>
                    <button type="button" onClick={() => skip(item)} className="h-9 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-sm font-medium text-[#059669]">Skip &amp; Fund Goal</button>
                  </div>
                </article>
              );
            })}
            {!coolingItems.length && <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 md:col-span-2">No purchases are cooling. Lock an item to start.</div>}
          </div>
        )}
      </section>
    </main>
  );
}
