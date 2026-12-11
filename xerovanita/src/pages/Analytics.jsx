import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Download, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFinance } from "../context/FinanceContext";
import { formatCompactPKR, formatPKR } from "../utils/formatters";

export default function Analytics() {
  const { data, user } = useFinance();
  const [range, setRange] = useState("daily");
  const transactions = useMemo(() => data.transactions || [], [data.transactions]);

  const chartData = useMemo(() => {
    const now = new Date();
    const days = range === "weekly" ? 7 : 30;
    if (range === "monthly") {
      return Array.from({ length: 12 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const items = transactions.filter((item) => item.date?.startsWith(key));
        return { label: date.toLocaleDateString("en-PK", { month: "short" }), income: items.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0), expense: items.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0) };
      });
    }
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(now);
      date.setDate(now.getDate() - (days - 1 - index));
      const key = date.toISOString().slice(0, 10);
      const items = transactions.filter((item) => item.date === key);
      return { label: range === "weekly" ? date.toLocaleDateString("en-PK", { weekday: "short" }) : String(date.getDate()), income: items.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0), expense: items.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0) };
    });
  }, [transactions, range]);

  if (!user) return <Navigate to="/login" replace />;
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);

  const exportCSV = () => {
    const header = ["Date", "Time", "Type", "Title", "Category", "Amount", "Note"];
    const rows = transactions.map((item) => [item.date, item.time || "", item.type, item.title, item.category, item.amount, item.note || ""]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "xerovanita-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const summary = [
    ["Income", income, TrendingUp, "text-[#059669]", "bg-[#ECFDF5]"],
    ["Expenses", expense, TrendingDown, "text-[#DC2626]", "bg-[#FEF2F2]"],
    ["Net balance", income - expense, Wallet, "text-[#2563EB]", "bg-[#EFF6FF]"],
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Money movement</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Money Intelligence</h1></div>
        <button onClick={exportCSV} className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-slate-400"><span className="flex items-center justify-center gap-2"><Download className="h-4 w-4" />Export CSV</span></button>
      </header>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map(([label, value, Icon, color, tint]) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p><span className={`rounded-md p-2 ${tint}`}><Icon className={`h-5 w-5 ${color}`} /></span></div>
            <p className={`mt-4 text-2xl font-semibold tabular-nums ${color}`}>{formatPKR(value)}</p>
          </article>
        ))}
      </div>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-bold text-slate-900">Cash flow</h2><p className="mt-1 text-sm text-slate-500">Income and expenses over time</p></div>
          <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
            {[["daily", "30 days"], ["weekly", "7 days"], ["monthly", "12 months"]].map(([key, label]) => <button key={key} onClick={() => setRange(key)} className={`h-9 rounded-md px-3 text-xs font-medium ${range === key ? "bg-white text-[#2563EB] shadow-sm" : "text-slate-600"}`}>{label}</button>)}
          </div>
        </div>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <defs><linearGradient id="income" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={0.18}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={formatCompactPKR} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => formatPKR(value)} contentStyle={{ border: "1px solid #E2E8F0", borderRadius: 8, color: "#0F172A" }} />
              <Legend />
              <Area type="monotone" dataKey="income" name="Income" stroke="#059669" strokeWidth={2} fill="url(#income)" />
              <Area type="monotone" dataKey="expense" name="Expenses" stroke="#DC2626" strokeWidth={2} fill="#FEF2F2" fillOpacity={0.7} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </main>
  );
}
