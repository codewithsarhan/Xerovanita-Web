import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { ChevronDown, ChevronRight, ShoppingBag, Utensils, Car, ReceiptText, GraduationCap, HeartPulse, Shirt, RefreshCw, Layers3 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatNumber } from "../utils/formatters";
import { useToast } from "../components/ToastProvider";

const icons = {
  "Food & Dining": Utensils,
  "Clothes & Apparel": Shirt,
  "Transport & Fuel": Car,
  "Transport & Vehicle": Car,
  "Vehicle": Car,
  "Bills & Utilities": ReceiptText,
  "Education": GraduationCap,
  "Health & Medical": HeartPulse,
  "Shopping": ShoppingBag,
  "Subscriptions": RefreshCw,
};

const toCents = (value) => Math.round((Number(value) || 0) * 100);
const fromCents = (value) => value / 100;
const rs = (value) => `Rs. ${formatNumber(fromCents(value))}`;
const localeRs = (value) => `Rs. ${fromCents(value).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

export default function Budget() {
  const { data, user, updateProfile, saveCategoryLimits: persistCategoryLimits } = useFinance();
  const { showToast } = useToast();
  const [limit, setLimit] = useState(data.profile?.monthlyBudgetLimit ?? 0);
  const [categoryLimits, setCategoryLimits] = useState(data.categoryLimits || {});
  const [activeCategory, setActiveCategory] = useState(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const effectiveCategoryLimits = useMemo(
    () => ({ ...(data.categoryLimits || {}), ...categoryLimits }),
    [data.categoryLimits, categoryLimits],
  );

  const monthExpenses = useMemo(() => {
    const now = new Date();
    return (data.transactions || []).filter((item) => {
      if (item.type !== "expense") return false;
      let date = null;
      if (item.date) date = new Date(`${item.date}T${item.time || "00:00"}:00`);
      else if (item.createdAt?.toDate) date = item.createdAt.toDate();
      else if (item.createdAt?.seconds) date = new Date(item.createdAt.seconds * 1000);
      return date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    });
  }, [data.transactions]);

  const categories = useMemo(() => {
    const totals = new Map();
    monthExpenses.forEach((item) => {
      const name = String(item.category || "Other").trim() || "Other";
      const current = totals.get(name) || { spentCents: 0, receipts: [] };
      current.spentCents += toCents(item.amount);
      current.receipts.push(item);
      totals.set(name, current);
    });
    const result = [...totals.entries()].map(([name, value]) => ({ name, ...value }));
    Object.keys(effectiveCategoryLimits).forEach((name) => {
      if (!totals.has(name)) result.push({ name, spentCents: 0, receipts: [] });
    });
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [monthExpenses, effectiveCategoryLimits]);

  if (!user) return <Navigate to="/login" replace />;

  const totalBudgetCents = toCents(limit);
  const totalSpentCents = monthExpenses.reduce((sum, item) => sum + toCents(item.amount), 0);
  const differenceCents = totalBudgetCents - totalSpentCents;
  const percentageUsed = totalBudgetCents > 0 ? Math.min((totalSpentCents / totalBudgetCents) * 100, 100) : 0;
  const overBudget = totalBudgetCents > 0 && totalSpentCents > totalBudgetCents;
  const nearLimit = totalBudgetCents > 0 && !overBudget && percentageUsed >= 80;

  const saveBudgetLimit = async () => {
    setError("");
    if (Number(limit) < 0) {
      setError("Monthly limit cannot be negative.");
      return;
    }
    const result = await updateProfile({ monthlyBudgetLimit: Number(limit) });
    if (!result?.ok) {
      setError(result?.error || "Unable to save budget limit.");
      showToast(result?.error || "Unable to save budget limit.", { type: "error" });
      return;
    }
    setSaved("Limit saved.");
    setTimeout(() => setSaved(""), 2200);
    showToast("Monthly budget limit saved.");
  };

  const updateCategoryLimit = (name, value) => {
    setCategoryLimits((current) => ({ ...current, [name]: Number(value) || 0 }));
  };

  const saveCategoryLimits = async () => {
    setError("");
    const result = await persistCategoryLimits(effectiveCategoryLimits);
    if (!result?.ok) {
      setError(result?.error || "Unable to save category limits.");
      showToast(result?.error || "Unable to save category limits.", { type: "error" });
      return;
    }
    setSaved("Category limits saved.");
    setTimeout(() => setSaved(""), 2200);
    showToast("Category limits saved.");
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Present money control</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Budgets</h1>
      </header>

      {saved && <p className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm text-[#059669]">{saved}</p>}
      {error && <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{error}</p>}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-lg font-bold text-slate-900">Monthly Budget Limit</h2>
            <label className="mt-4 block text-sm font-medium text-slate-700">Monthly Budget Limit (Rs.)</label>
            <input type="number" min="0" value={limit} onChange={(event) => setLimit(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-slate-900 outline-none transition-all duration-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setLimit((Number(limit) || 0) + 5000)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:border-slate-300">+5,000</button>
              <button type="button" onClick={() => setLimit((Number(limit) || 0) + 10000)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:border-slate-300">+10,000</button>
              <button type="button" onClick={() => setLimit(0)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:border-slate-300">Reset</button>
            </div>
            <button type="button" onClick={saveBudgetLimit} className="mt-4 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-200 hover:bg-[#1D4ED8]">Save Limit</button>
          </div>

          <div className="lg:col-span-8">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Monthly Limit</p><p className="mt-2 text-xl font-semibold tabular-nums text-slate-900">{rs(totalBudgetCents)}</p></div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Spent</p><p className="mt-2 text-xl font-semibold tabular-nums text-slate-900">{rs(totalSpentCents)}</p></div>
              <div className={`rounded-lg border p-4 ${overBudget ? "border-red-300 bg-red-50" : nearLimit ? "border-[#FDE68A] bg-[#FFFBEB]" : "border-[#A7F3D0] bg-[#ECFDF5]"}`}><p className="text-xs font-medium uppercase tracking-wider text-slate-500">{overBudget ? "Over Budget" : "Remaining"}</p><p className={`mt-2 text-xl font-semibold tabular-nums ${overBudget ? "text-[#DC2626]" : nearLimit ? "text-[#D97706]" : "text-[#059669]"}`}>{overBudget ? rs(Math.abs(differenceCents)) : rs(differenceCents)}</p></div>
            </div>

            <div className={`mt-4 rounded-lg border p-4 ${overBudget ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"}`}>
              {overBudget && (
                <div className="mb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#DC2626]">Over Budget by {localeRs(Math.abs(differenceCents))}</h3>
                    <span className="rounded-full border border-red-300 bg-red-100 px-2 py-1 text-xs font-semibold text-[#DC2626]">Over Budget</span>
                  </div>
                  <p className="mt-1 text-sm text-[#DC2626]">Your total spending ({localeRs(totalSpentCents)}) has exceeded your monthly budget limit ({localeRs(totalBudgetCents)}) by {localeRs(Math.abs(differenceCents))}.</p>
                </div>
              )}
              {nearLimit && <div className="mb-3 flex justify-end"><span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-1 text-xs font-medium text-[#D97706]">Warning: Nearing Monthly Budget Limit</span></div>}
              <div className={`h-3 overflow-hidden rounded-full border ${overBudget ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-100"}`}>
                <div className={`h-full transition-all duration-200 ease-out ${overBudget ? "bg-[#DC2626]" : nearLimit ? "bg-[#D97706]" : "bg-[#059669]"}`} style={{ width: `${overBudget ? 100 : percentageUsed}%` }} />
              </div>
              <p className="mt-2 text-xs tabular-nums text-slate-500">{percentageUsed.toFixed(0)}% used · {monthExpenses.length} expense receipts this month</p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Category Management</h2>
          <button type="button" onClick={saveCategoryLimits} className="h-9 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:border-slate-400">Save category limits</button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const limitCents = toCents(effectiveCategoryLimits[category.name]);
            const overLimit = limitCents > 0 && category.spentCents > limitCents;
            const share = totalSpentCents > 0 ? (category.spentCents / totalSpentCents) * 100 : 0;
            const Icon = icons[category.name] || Layers3;
            const open = activeCategory === category.name;
            return (
              <article key={category.name} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:border-slate-300 hover:shadow-md">
                <div className="p-5">
                  <button type="button" onClick={() => setActiveCategory(open ? null : category.name)} className="w-full text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2"><Icon className="h-4 w-4 flex-none text-slate-600" /><h3 className="truncate text-sm font-bold text-slate-900">{category.name}</h3></div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs tabular-nums text-slate-600">{category.receipts.length} items</span>
                  </div>
                  <p className="mt-4 text-xl font-semibold tabular-nums text-slate-900">{rs(category.spentCents)}</p>
                  <p className="mt-1 text-xs text-slate-500">{share.toFixed(1)}% of total spending</p>
                  {overLimit && <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-2 py-1 text-xs font-semibold text-[#DC2626]">Over Category Limit by {localeRs(category.spentCents - limitCents)}</p>}
                  </button>
                  <div className="mt-3 flex items-end gap-2">
                    <label className="flex-1 text-xs text-slate-500">Category limit (Rs.)
                      <input type="number" min="0" value={effectiveCategoryLimits[category.name] ?? ""} onChange={(event) => updateCategoryLimit(category.name, event.target.value)} onBlur={saveCategoryLimits} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
                    </label>
                    <button type="button" aria-label={open ? "Close category receipts" : "Open category receipts"} onClick={() => setActiveCategory(open ? null : category.name)} className="mb-0.5 grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">{open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!categories.length && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No expenses or category limits recorded this month.</p>}
      </section>

      {activeCategory && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">{activeCategory} audit</h2>
            <button type="button" onClick={() => setActiveCategory(null)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:border-slate-300">Close</button>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {(categories.find((item) => item.name === activeCategory)?.receipts || []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-900">{item.place || item.title || "Expense"}</p><p className="mt-0.5 text-xs text-slate-500">{item.date}{item.time ? ` · ${item.time}` : ""}</p></div>
                <span className="text-sm font-semibold tabular-nums text-[#DC2626]">{rs(toCents(item.amount))}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
