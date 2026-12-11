import { WalletCards, TrendingUp, TrendingDown } from "lucide-react";
import { formatPKR } from "../utils/formatters";

export default function SummaryCards({ transactions, goals = [] }) {
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
  const savings = goals.reduce((sum, item) => sum + Number(item.savedAmount || 0), 0);
  const cards = [
    { label: "Net Balance", value: income - expenses, icon: WalletCards, color: "text-[#2563EB]", tint: "bg-[#EFF6FF]" },
    { label: "Total Income", value: income, icon: TrendingUp, color: "text-[#059669]", tint: "bg-[#ECFDF5]" },
    { label: "Total Expenses", value: expenses, icon: TrendingDown, color: "text-[#DC2626]", tint: "bg-[#FEF2F2]" },
    { label: "Total Savings", value: savings, icon: TrendingUp, color: "text-[#059669]", tint: "bg-[#ECFDF5]" },
  ];
  return (
    <div className="grid grid-cols-1 gap-5 items-stretch sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, color, tint }) => (
        <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-150 ease-in-out hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
            <div className={`rounded-md p-2 ${tint}`}><Icon className={`h-5 w-5 ${color}`} strokeWidth={2} /></div>
          </div>
          <p className={`mt-4 text-2xl font-semibold tabular-nums ${color}`}>{formatPKR(value)}</p>
        </article>
      ))}
    </div>
  );
}
