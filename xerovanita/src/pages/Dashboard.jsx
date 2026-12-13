import { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import { useImpulseShield } from "../hooks/useImpulseShield";
import SummaryCards from "../components/SummaryCards";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompactPKR, formatPKR } from "../utils/formatters";

export default function Dashboard() {
  const { data, user } = useFinance();
  const { totalSaved, coolingItems } = useImpulseShield();
  const [month, setMonth] = useState("all");

  const filteredTransactions = useMemo(() => month === "all"
    ? data.transactions
    : data.transactions.filter((item) => item.date?.startsWith(month)), [data.transactions, month]);
  const months = useMemo(() => [...new Set(data.transactions.map((item) => item.date?.slice(0, 7)).filter(Boolean))].sort().reverse(), [data.transactions]);
  const fullName = data.profile?.fullName || data.profile?.name || user?.displayName || "User";
  const chartData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 30 }, (_, index) => {
      const date = new Date(now);
      date.setDate(now.getDate() - (29 - index));
      const key = date.toISOString().slice(0, 10);
      const items = data.transactions.filter((item) => item.date === key);
      return {
        label: String(date.getDate()),
        income: items.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0),
        expense: items.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0),
      };
    });
  }, [data.transactions]);
  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Personal workspace</p><h1 className="mt-1 max-w-full break-words text-2xl font-bold leading-tight tracking-tight text-slate-900">Welcome, {fullName}</h1></div>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-all duration-150 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"><option value="all">All Months</option>{months.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        </div>
      </header>
      <SummaryCards transactions={filteredTransactions} goals={data.goals} />
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link to="/impulse-shield" className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Impulse Shield</p>
          <p className="mt-2 text-xl font-semibold tabular-nums text-slate-900">{formatPKR(totalSaved)} saved</p>
          <p className="mt-1 text-xs text-slate-500">{coolingItems.length} active cooling {coolingItems.length === 1 ? "item" : "items"}</p>
        </Link>
      </section>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <h2 className="text-lg font-bold text-slate-900">Real-time cash flow</h2>
        <p className="mt-1 text-sm text-slate-500">Income and expenses update instantly from Firestore</p>
        <div className="mt-5 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <defs>
                <linearGradient id="incomeLive" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={0.18}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={formatCompactPKR} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => formatPKR(value)} contentStyle={{ border: "1px solid #E2E8F0", borderRadius: 8 }} />
              <Area type="monotone" dataKey="income" name="Income" stroke="#059669" strokeWidth={2} fill="url(#incomeLive)" />
              <Area type="monotone" dataKey="expense" name="Expenses" stroke="#DC2626" strokeWidth={2} fill="#FEF2F2" fillOpacity={0.7} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5"><TransactionForm /></div>
        <div className="lg:col-span-7"><TransactionList transactions={filteredTransactions} /></div>
      </div>
    </main>
  );
}
