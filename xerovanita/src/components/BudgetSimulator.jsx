import { useState } from "react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";

export default function BudgetSimulator({ income }) {
  const { data, saveSplitRatio } = useFinance();
  const [needs, setNeeds] = useState(data.splitRatio?.needs ?? 50);
  const [wants, setWants] = useState(data.splitRatio?.wants ?? 30);
  const [savings, setSavings] = useState(data.splitRatio?.savings ?? 20);
  const [saved, setSaved] = useState(false);

  const update = (kind, value) => {
    const next = Number(value);
    if (kind === "needs") setNeeds(next);
    if (kind === "wants") setWants(next);
    if (kind === "savings") setSavings(next);
  };

  const items = [
    ["Needs", needs, "needs"],
    ["Wants", wants, "wants"],
    ["Savings", savings, "savings"],
  ];

  return (
    <section className="rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)]">
      <div className="flex items-start justify-between">
        <div><h2 className="font-semibold text-[#1E293B]">50/30/20 Split</h2><p className="mt-1 text-sm text-[#64748B]">Based on {formatPKR(income)} income</p></div>
        {saved && <span className="rounded-full bg-[#D1FAE5] px-2 py-1 text-xs font-medium text-[#10B981]">Saved</span>}
      </div>
      <div className="mt-5 space-y-5">
        {items.map(([label, value, kind]) => (
          <div key={kind}>
            <div className="mb-2 flex justify-between text-sm"><span className="text-[#64748B]">{label}</span><span className="font-medium tabular-nums text-[#1E293B]">{value}% · {formatPKR(income * value / 100)}</span></div>
            <input type="range" min="0" max="100" value={value} onChange={(e) => update(kind, e.target.value)} className="h-1.5 w-full cursor-pointer accent-[#102A43]" />
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
        <span className={`text-sm ${needs + wants + savings === 100 ? "text-[#10B981]" : "text-[#E11D48]"}`}>Total: {needs + wants + savings}%</span>
        <button onClick={() => { saveSplitRatio({ needs, wants, savings }); setSaved(true); setTimeout(() => setSaved(false), 1800); }} className="rounded-md bg-[#102A43] px-4 py-2 text-sm font-medium text-white hover:bg-[#164E63]">Save Split Ratio</button>
      </div>
    </section>
  );
}
