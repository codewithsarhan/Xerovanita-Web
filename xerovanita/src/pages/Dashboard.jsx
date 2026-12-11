import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import SummaryCards from "../components/SummaryCards";
import TransactionForm from "../components/TransactionForm";
import BudgetSimulator from "../components/BudgetSimulator";
import TransactionList from "../components/TransactionList";

export default function Dashboard() {
  const { data, user } = useFinance();
  const [month, setMonth] = useState("all");

  const filteredTransactions = useMemo(() => month === "all"
    ? data.transactions
    : data.transactions.filter((item) => item.date?.startsWith(month)), [data.transactions, month]);
  const income = filteredTransactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const months = useMemo(() => [...new Set(data.transactions.map((item) => item.date?.slice(0, 7)).filter(Boolean))].sort().reverse(), [data.transactions]);
  const name = data.profile?.name?.split(" ")[0] || "there";
  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm text-[#64748B]">Personal workspace</p><h1 className="mt-1 text-2xl font-semibold text-[#1E293B]">Good day, {name}</h1></div>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border-[1.5px] border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none focus:border-[#102A43]"><option value="all">All Months</option>{months.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        </div>
      </header>
      <SummaryCards transactions={filteredTransactions} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <TransactionForm />
        <BudgetSimulator income={income} />
      </div>
      <TransactionList transactions={filteredTransactions} />
    </main>
  );
}
