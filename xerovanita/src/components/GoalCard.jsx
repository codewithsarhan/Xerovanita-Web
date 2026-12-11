import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function GoalCard({ goal }) {
  const { addGoalDeposit, deleteGoal } = useFinance();
  const [deposit, setDeposit] = useState("");
  const target = Number(goal.targetAmount);
  const saved = Number(goal.savedAmount);
  const remaining = Math.max(target - saved, 0);
  const monthly = Number(goal.monthlyContribution) || 0;
  const months = remaining <= 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;
  const progress = Math.min((saved / target) * 100, 100);

  const fund = (event) => {
    event.preventDefault();
    if (Number(deposit) > 0) {
      addGoalDeposit(goal.id, Number(deposit));
      setDeposit("");
    }
  };

  return (
    <article className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-semibold text-[#1E293B]">{goal.title}</h3><p className="mt-1 text-sm text-[#64748B]">{goal.category || "Goal"} · {formatPKR(saved)} of {formatPKR(target)}</p>{goal.deadline && <p className="mt-1 text-xs text-[#64748B]">Deadline: {goal.deadline}</p>}</div>
        <button aria-label={`Delete ${goal.title}`} onClick={() => deleteGoal(goal.id)} className="rounded p-1.5 text-[#64748B] hover:bg-[#FFE4E6] hover:text-[#E11D48]"><Trash2 size={16} /></button>
      </div>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#D1FAE5]"><div className="h-full rounded-full bg-[#102A43]" style={{ width: `${progress}%` }} /></div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-sm tabular-nums text-[#64748B]">{Math.round(progress)}% funded</span>
        {saved >= target
          ? <span className="rounded-full bg-[#D1FAE5] px-2.5 py-1 text-xs font-semibold text-[#10B981]">Goal Achieved</span>
          : <span className="rounded-full bg-[#D1FAE5] px-2.5 py-1 text-xs font-medium text-[#102A43]">{months ? `${months} months remaining` : "Set a contribution"}</span>}
      </div>
      {saved < target && (
        <form onSubmit={fund} className="mt-5 flex gap-2">
          <input type="number" min="1" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="Deposit PKR" className="min-w-0 flex-1 rounded-md border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#102A43]" />
          <button type="submit" className="rounded-md bg-[#102A43] px-3 py-2 text-sm font-medium text-white hover:bg-[#164E63]">Add</button>
        </form>
      )}
    </article>
  );
}
