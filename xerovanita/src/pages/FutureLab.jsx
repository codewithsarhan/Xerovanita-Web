import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function FutureLab() {
  const { data, user } = useFinance();
  const [monthlySaving, setMonthlySaving] = useState(5000);
  const [years, setYears] = useState(1);
  const [scenario, setScenario] = useState("expense-10");

  const transactions = data.transactions || [];
  const monthlyIncome = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0) / 12;
  const monthlyExpense = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0) / 12;
  const currentSurplus = monthlyIncome - monthlyExpense;
  const savings = (data.goals || []).reduce((sum, goal) => sum + Number(goal.savedAmount || 0), 0);

  const projection = useMemo(() => Array.from({ length: years * 12 + 1 }, (_, month) => ({
    month,
    label: month === 0 ? "Now" : `${month}m`,
    wealth: savings + monthlySaving * month,
  })), [years, monthlySaving, savings]);

  const scenarioResult = useMemo(() => {
    const multiplier = scenario === "expense-10" ? 1.1 : scenario === "income-down-15" ? 0.85 : 1;
    const extraSaving = scenario === "save-extra-5000" ? 5000 : 0;
    const adjustedIncome = scenario === "income-down-15" ? monthlyIncome * multiplier : monthlyIncome;
    const adjustedExpense = scenario === "expense-10" ? monthlyExpense * 1.1 : monthlyExpense;
    const monthlyBalance = adjustedIncome - adjustedExpense + extraSaving;
    return {
      monthlyBalance,
      futureBalance: savings + monthlyBalance * years * 12,
      impact: monthlyBalance - currentSurplus,
    };
  }, [scenario, monthlyIncome, monthlyExpense, currentSurplus, savings, years]);

  const personality = useMemo(() => {
    const savingsRate = monthlyIncome > 0 ? currentSurplus / monthlyIncome : 0;
    if ((data.goals || []).length > 0 && savingsRate >= 0.2) return "Goal Focused";
    if (savingsRate >= 0.25) return "Consistent Saver";
    if (savingsRate < 0) return "Impulsive Spender";
    return "Planner";
  }, [currentSurplus, monthlyIncome, data.goals]);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Future intelligence</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Future Lab</h1></header>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-8">
          <h2 className="text-lg font-bold text-slate-900">Future money simulator</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Monthly saving amount
              <input type="range" min="0" max="100000" step="1000" value={monthlySaving} onChange={(event) => setMonthlySaving(Number(event.target.value))} className="mt-3 w-full accent-[#2563EB]" />
              <span className="mt-1 block text-lg font-semibold tabular-nums text-slate-900">{formatPKR(monthlySaving)}</span>
            </label>
            <fieldset>
              <legend className="text-sm font-medium text-slate-700">Time horizon</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[["6 Months", 0.5], ["1 Year", 1], ["3 Years", 3], ["5 Years", 5]].map(([label, value]) => (
                  <button key={label} type="button" onClick={() => setYears(value)} className={`h-9 rounded-lg border text-xs font-medium transition-all duration-200 ${years === value ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]" : "border-slate-200 text-slate-600"}`}>{label}</button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projection} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                <defs><linearGradient id="wealth" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#7C3AED" stopOpacity={0.18}/><stop offset="95%" stopColor="#7C3AED" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tickFormatter={(value) => `${Math.round(value / 1000)}k`} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatPKR(value)} />
                <Area type="monotone" dataKey="wealth" name="Projected wealth" stroke="#7C3AED" strokeWidth={2} fill="url(#wealth)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#7C3AED]">Money personality</p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{personality}</h2>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>• Savings rate: {(monthlyIncome > 0 ? currentSurplus / monthlyIncome * 100 : 0).toFixed(1)}%</li>
              <li>• {monthlyIncome > 0 ? "Keep tracking income consistently." : "Record income to improve insights."}</li>
              <li>• {monthlyExpense > 0 ? "Review your largest expense categories monthly." : "No expense history is available yet."}</li>
            </ul>
          </section>
        </aside>
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <h2 className="text-lg font-bold text-slate-900">What if? scenario tester</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-[250px_1fr]">
          <select value={scenario} onChange={(event) => setScenario(event.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-600">
            <option value="expense-10">Monthly expenses increase 10%</option>
            <option value="save-extra-5000">Save Rs. 5,000 extra monthly</option>
            <option value="income-down-15">Income drops 15%</option>
          </select>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">New monthly balance</p><p className="mt-1 font-semibold tabular-nums text-slate-900">{formatPKR(scenarioResult.monthlyBalance)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Projected balance</p><p className="mt-1 font-semibold tabular-nums text-slate-900">{formatPKR(scenarioResult.futureBalance)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Monthly impact</p><p className={`mt-1 font-semibold tabular-nums ${scenarioResult.impact >= 0 ? "text-[#059669]" : "text-[#DC2626]"}`}>{formatPKR(scenarioResult.impact)}</p></div>
          </div>
        </div>
      </section>
    </main>
  );
}
