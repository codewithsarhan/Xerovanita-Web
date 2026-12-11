import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Download, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFinance } from "../context/FinanceContext";
import { formatCompactPKR, formatPKR } from "../utils/formatters";

const cardClass =
  "rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]";

export default function Analytics() {
  const { data, user } = useFinance();
  const [range, setRange] = useState("daily");

  const chartData = useMemo(() => {
    const now = new Date();
    const income = [];
    const expense = [];
    const transactions = data.transactions || [];

    if (range === "hourly") {
      const todayKey = now.toISOString().slice(0, 10);
      for (let hour = 0; hour < 24; hour += 2) {
        const label = `${String(hour).padStart(2, "0")}:00`;
        income.push({
          label,
          income: transactions.filter((item) => item.date === todayKey && item.type === "income" && item.time && Number(item.time.slice(0, 2)) >= hour && Number(item.time.slice(0, 2)) < hour + 2).reduce((sum, item) => sum + Number(item.amount), 0),
          expense: transactions.filter((item) => item.date === todayKey && item.type === "expense" && item.time && Number(item.time.slice(0, 2)) >= hour && Number(item.time.slice(0, 2)) < hour + 2).reduce((sum, item) => sum + Number(item.amount), 0),
        });
      }
      return income;
    }

    if (range === "monthly") {
      for (let offset = 11; offset >= 0; offset -= 1) {
        const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const monthTransactions = transactions.filter((item) => item.date?.startsWith(key));
        expense.push({
          label: date.toLocaleDateString("en-PK", { month: "short" }),
          income: monthTransactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0),
          expense: monthTransactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0),
        });
      }
      return expense;
    }

    const days = range === "weekly" ? 7 : 30;
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      const dayTransactions = transactions.filter((item) => item.date === key);
      income.push({
        label: range === "weekly" ? date.toLocaleDateString("en-PK", { weekday: "short" }) : String(date.getDate()),
        income: dayTransactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0),
        expense: dayTransactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0),
      });
    }
    return income;
  }, [data.transactions, range]);

  const categories = useMemo(() => {
    const totals = {};
    (data.transactions || []).filter((item) => item.type === "expense").forEach((item) => {
      totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [data.transactions]);

  const totals = useMemo(() => {
    const income = (data.transactions || []).filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
    const expense = (data.transactions || []).filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
    return { income, expense, balance: income - expense };
  }, [data.transactions]);

  if (!user) return <Navigate to="/login" replace />;

  const exportCSV = () => {
    const header = ["Date", "Time", "Type", "Title", "Category", "Amount", "Note"];
    const rows = (data.transactions || []).map((item) => [item.date, item.time || "", item.type, item.title, item.category, item.amount, item.note || ""]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "xerovanita-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const summary = [
    ["Income", totals.income, TrendingUp, "text-[#10B981]", "bg-[#D1FAE5]"],
    ["Expenses", totals.expense, TrendingDown, "text-[#E11D48]", "bg-[#FFE4E6]"],
    ["Net balance", totals.balance, Wallet, "text-[#102A43]", "bg-[#D1FAE5]"],
  ];
  const colors = ["#102A43", "#34D399", "#7DD3FC", "#BAE6FD", "#164E63", "#A7F3D0"];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm text-[#64748B]">Money movement</p><h1 className="mt-1 text-2xl font-semibold text-[#1E293B]">Analytics</h1></div>
        <button onClick={exportCSV} className="inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] shadow-[0_4px_20px_-4px_rgba(2,132,197,0.08)]"><Download size={16} />Export CSV</button>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {summary.map(([label, value, Icon, color, tint]) => (
          <article key={label} className={cardClass}>
            <div className="flex items-center justify-between"><p className="text-sm text-[#64748B]">{label}</p><span className={`rounded-lg p-2 ${tint}`}><Icon size={18} className={color} /></span></div>
            <p className={`mt-4 text-2xl font-semibold tabular-nums ${color}`}>{formatPKR(value)}</p>
          </article>
        ))}
      </div>

      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-semibold text-[#1E293B]">Income and expenses</h2><p className="mt-1 text-sm text-[#64748B]">Compare cash flow across time</p></div>
          <div className="flex flex-wrap gap-1 rounded-lg bg-[#F8FAFC] p-1">
            {[["hourly", "Hourly"], ["daily", "30 days"], ["weekly", "7 days"], ["monthly", "12 months"]].map(([key, label]) => (
              <button key={key} onClick={() => setRange(key)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${range === key ? "bg-white text-[#102A43] shadow-sm" : "text-[#64748B]"}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <defs><linearGradient id="income" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34D399" stopOpacity={0.28}/><stop offset="95%" stopColor="#34D399" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={formatCompactPKR} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => formatPKR(value)} contentStyle={{ border: "1.5px solid #E2E8F0", borderRadius: 10, color: "#1E293B" }} />
              <Legend />
              <Area type="monotone" dataKey="income" name="Income" stroke="#34D399" strokeWidth={2} fill="url(#income)" />
              <Area type="monotone" dataKey="expense" name="Expenses" stroke="#102A43" strokeWidth={2} fill="#D1FAE5" fillOpacity={0.55} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <article className={cardClass}>
          <h2 className="font-semibold text-[#1E293B]">Spending by category</h2>
          <div className="mt-4 h-72">
            {categories.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={categories} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>{categories.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => formatPKR(value)} /></PieChart>
              </ResponsiveContainer>
            ) : <div className="grid h-full place-items-center text-sm text-[#64748B]">No expense data yet.</div>}
          </div>
        </article>
        <article className={cardClass}>
          <h2 className="font-semibold text-[#1E293B]">Category totals</h2>
          <div className="mt-4 h-72">
            {categories.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} layout="vertical" margin={{ left: 18, right: 12 }}>
                  <CartesianGrid stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" tickFormatter={formatCompactPKR} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatPKR(value)} />
                  <Bar dataKey="value" name="Spent" fill="#102A43" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="grid h-full place-items-center text-sm text-[#64748B]">No expense data yet.</div>}
          </div>
        </article>
      </section>
    </main>
  );
}
