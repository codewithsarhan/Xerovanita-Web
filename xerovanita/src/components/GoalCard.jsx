import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";
import { useToast } from "./ToastProvider";

export default function GoalCard({ goal }) {
  const { data, addGoalDeposit, deleteGoal } = useFinance();
  const { showToast } = useToast();
  const [deposit, setDeposit] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const target = Number(goal.targetAmount);
  const saved = Number(goal.savedAmount);
  const remaining = Math.max(target - saved, 0);
  const monthly = Number(goal.monthlyContribution) || 0;
  const months = remaining <= 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;
  const progress = target > 0 ? Math.min((saved / target) * 100, 100) : 0;

  const removeGoal = async () => {
    if (!window.confirm(`Delete "${goal.title}"?`)) return;
    const result = await deleteGoal(goal.id);
    result?.ok
      ? showToast("Goal deleted.")
      : showToast(result?.error || "Unable to delete goal.", { type: "error" });
  };

  const fund = async (event) => {
    event.preventDefault();
    if (busyRef.current) return;
    if (Number(deposit) <= 0) { setError("Enter a valid deposit."); return; }
    busyRef.current = true;
    setBusy(true);
    try {
      const result = await addGoalDeposit(goal.id, Number(deposit));
      if (!result?.ok) { setError(result?.error || "Unable to add deposit."); return; }
      setDeposit("");
      setError("");
      showToast("Deposit added to your goal.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-slate-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="text-base font-bold text-slate-900">{goal.title}</h3><p className="mt-1 text-sm text-slate-500">{goal.category || "Goal"} · {formatPKR(saved)} of {formatPKR(target)}</p>{goal.deadline && <p className="mt-1 text-xs text-slate-500">Deadline: {goal.deadline}</p>}</div>
        <button aria-label={`Delete ${goal.title}`} onClick={removeGoal} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-[#FEF2F2] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
      </div>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#7C3AED]" style={{ width: `${progress}%` }} /></div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm tabular-nums text-slate-500">{Math.round(progress)}% funded</span>
        {saved >= target ? <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#059669]">Goal achieved</span> : <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-1 text-xs font-medium text-[#7C3AED]">{months ? `${months} months remaining` : "Set a contribution"}</span>}
      </div>
      {saved < target && (
        <div className="mt-5">
          <p className="mb-2 text-xs text-slate-500">Available from saved money: <span className="font-semibold tabular-nums text-slate-700">{formatPKR(Number(data.profile?.savedMoneyBalance || 0))}</span></p>
          <form onSubmit={fund} className="flex gap-2">
            <input type="number" min="0.01" step="0.01" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="Deposit from savings" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
            <button type="submit" disabled={busy} className="h-10 rounded-lg bg-[#2563EB] px-3 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Adding..." : "Add"}</button>
          </form>
        </div>
      )}
      {error && <p className="mt-3 text-xs text-[#DC2626]">{error}</p>}
    </article>
  );
}
