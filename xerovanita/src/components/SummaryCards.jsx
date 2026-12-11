import { WalletCards, TrendingUp, TrendingDown } from "lucide-react";
import { formatPKR } from "../utils/formatters";

export default function SummaryCards({ transactions }) {
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
  const cards = [
    { label: "Net Balance", value: income - expenses, icon: WalletCards, color: "text-[#102A43]", tint: "bg-[#D1FAE5]" },
    { label: "Total Income", value: income, icon: TrendingUp, color: "text-[#10B981]", tint: "bg-[#D1FAE5]" },
    { label: "Total Expenses", value: expenses, icon: TrendingDown, color: "text-[#E11D48]", tint: "bg-[#FFE4E6]" },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map(({ label, value, icon: Icon, color, tint }) => (
        <article key={label} className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#64748B]">{label}</p>
            <div className={`rounded-md p-2 ${tint}`}><Icon size={18} className={color} /></div>
          </div>
          <p className={`mt-4 text-2xl font-semibold tabular-nums ${color}`}>{formatPKR(value)}</p>
        </article>
      ))}
    </div>
  );
}
