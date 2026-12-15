import { useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2, Wallet } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { formatPKR } from "../utils/formatters";
import { useToast } from "../components/ToastProvider";

export default function SavedMoney() {
  const {
    data,
    user,
    addSavingsEntry,
    withdrawSavingsEntry,
    updateSavingsEntry,
    deleteSavingsEntry,
  } = useFinance();
  const { showToast } = useToast();
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const balance = Number(data.profile?.savedMoneyBalance || 0);
  const entries = useMemo(
    () => (data.savings || [])
      .filter((entry) => entry.type === "add" || entry.type === "withdraw")
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    [data.savings],
  );
  const added = Number(data.profile?.savedMoneyAdded || 0);
  const withdrawn = Number(data.profile?.savedMoneyWithdrawn || 0);

  if (!user) return <Navigate to="/login" replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (busyRef.current) return;
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const result = mode === "add"
        ? await addSavingsEntry(value, note)
        : await withdrawSavingsEntry(value, note);
      if (!result?.ok) {
        setError(result?.error || "Unable to update saved money.");
        showToast(result?.error || "Unable to update saved money.", { type: "error" });
        return;
      }
      setAmount("");
      setNote("");
      showToast(mode === "add" ? "Saved money added." : "Saved money withdrawn.", {
        actionLabel: "View saved money",
        actionTo: "/saved-money",
      });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editing || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const result = await updateSavingsEntry(editing.id, {
        amount: Number(editing.amount),
        note: editing.note,
        date: editing.date,
      });
      if (!result?.ok) {
        setError(result?.error || "Unable to edit savings receipt.");
        showToast(result?.error || "Unable to edit savings receipt.", { type: "error" });
        return;
      }
      setEditing(null);
      showToast("Savings receipt updated.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const removeEntry = async (entry) => {
    if (busyRef.current || !window.confirm("Delete this savings receipt?")) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const result = await deleteSavingsEntry(entry.id);
      if (result?.ok) {
        showToast("Savings receipt deleted.");
      } else {
        setError(result?.error || "Unable to delete savings receipt.");
        showToast(result?.error || "Unable to delete savings receipt.", { type: "error" });
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Personal reserves</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Saved Money</h1>
      </header>

      {error && <p className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]" role="alert">{error}</p>}

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between"><p className="text-xs font-medium uppercase tracking-wider text-[#059669]">Current balance</p><Wallet className="h-5 w-5 text-[#059669]" /></div>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{formatPKR(balance)}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-600">Total added</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{formatPKR(added)}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-600">Total withdrawn</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{formatPKR(withdrawn)}</p>
        </article>
      </section>

      <section className="mt-6 grid gap-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:grid-cols-12">
        <form onSubmit={submit} className="lg:col-span-5">
          <h2 className="text-lg font-bold text-slate-900">Update savings</h2>
          <div className="mt-4 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button type="button" onClick={() => setMode("add")} className={`h-10 rounded-md text-sm font-medium transition-all duration-200 ${mode === "add" ? "bg-white text-[#059669] shadow-sm" : "text-slate-600"}`}>Add money</button>
            <button type="button" onClick={() => setMode("withdraw")} className={`h-10 rounded-md text-sm font-medium transition-all duration-200 ${mode === "withdraw" ? "bg-white text-[#DC2626] shadow-sm" : "text-slate-600"}`}>Withdraw</button>
          </div>
          <label className="mt-4 block text-sm font-medium text-slate-700">Amount (PKR)
            <input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-slate-900 outline-none transition-all duration-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700">Note
            <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Example: Monthly savings" className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition-all duration-200 placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
          </label>
          <button type="submit" disabled={busy} className={`mt-4 h-11 w-full rounded-lg px-4 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${mode === "add" ? "bg-[#059669] hover:bg-[#047857]" : "bg-[#DC2626] hover:bg-[#B91C1C]"}`}>
            {busy ? "Saving..." : mode === "add" ? "Add saved money" : "Withdraw saved money"}
          </button>
        </form>

        <aside className="lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Savings activity</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {entries.map((entry) => (
              <article key={entry.id} className="flex items-center gap-3 py-4">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${entry.type === "add" ? "bg-[#ECFDF5] text-[#059669]" : "bg-[#FEF2F2] text-[#DC2626]"}`}>
                  {entry.type === "add" ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{entry.note || "Savings update"}</p>
                  <p className="mt-1 text-xs text-slate-600">{entry.date || "Recent"} · {entry.type === "add" ? "Money added" : "Money withdrawn"}</p>
                </div>
                <p className={`shrink-0 text-sm font-semibold tabular-nums ${entry.type === "withdraw" ? "text-[#DC2626]" : "text-[#059669]"}`}>
                  {entry.type === "withdraw" ? "-" : "+"}{formatPKR(entry.amount)}
                </p>
                {entry.type === "add" || entry.type === "withdraw" ? (
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label="Edit savings receipt" onClick={() => setEditing({ ...entry })} className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"><Pencil className="h-4 w-4" /></button>
                    <button type="button" aria-label="Delete savings receipt" onClick={() => removeEntry(entry)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-all duration-200 hover:bg-[#FEF2F2] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ) : null}
              </article>
            ))}
            {!entries.length && <p className="py-10 text-center text-sm text-slate-600">No savings receipts yet.</p>}
          </div>
        </aside>
      </section>

      {editing && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/20 px-4" role="dialog" aria-modal="true">
          <form onSubmit={saveEdit} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Edit savings receipt</h2>
            <label className="mt-4 block text-sm font-medium text-slate-700">Amount (PKR)
              <input type="number" min="0.01" step="0.01" value={editing.amount} onChange={(event) => setEditing({ ...editing, amount: event.target.value })} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700">Note
              <input value={editing.note || ""} onChange={(event) => setEditing({ ...editing, note: event.target.value })} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700">Date
              <input type="date" value={editing.date || ""} onChange={(event) => setEditing({ ...editing, date: event.target.value })} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700">Cancel</button>
              <button type="submit" disabled={busy} className="h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white disabled:opacity-50">Save changes</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
