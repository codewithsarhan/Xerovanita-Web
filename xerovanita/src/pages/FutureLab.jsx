import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { RotateCcw, Save, Trash2, TrendingUp } from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase/config";
import { useFinance } from "../context/FinanceContext";
import { useToast } from "../components/ToastProvider";
import { formatPKR } from "../utils/formatters";

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums text-slate-900 outline-none transition-all duration-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

const addMonths = (date, months) => {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
};

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-PK", {
    month: "long",
    year: "numeric",
  }).format(date);

const daysDifference = (later, earlier) =>
  Math.max(0, Math.round((later.getTime() - earlier.getTime()) / 86400000));

const formatDuration = (days) => {
  if (days <= 0) return "No change";
  const months = Math.floor(days / 30);
  const remainingDays = days % 30;
  if (months && remainingDays) return `${months} Months & ${remainingDays} Days Faster`;
  if (months) return `${months} Months Faster`;
  return `${remainingDays} Days Faster`;
};

export default function FutureLab() {
  const { user } = useFinance();
  const { showToast } = useToast();
  const [goals, setGoals] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [loadingGoals, setLoadingGoals] = useState(true);
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [selectedGoalId, setSelectedGoalId] = useState("all");
  const [scenarioName, setScenarioName] = useState("");
  const [extraSavings, setExtraSavings] = useState(0);
  const [diningCut, setDiningCut] = useState(false);
  const [sideHustle, setSideHustle] = useState(false);
  const [bonusDeposit, setBonusDeposit] = useState("");
  const [surpriseExpense, setSurpriseExpense] = useState("");
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);
  const [simulationNow] = useState(() => Date.now());

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return undefined;
    }

    const goalsUnsubscribe = onSnapshot(
      collection(db, "users", currentUser.uid, "goals"),
      (snapshot) => {
        setGoals(snapshot.docs.map((goalDoc) => ({ id: goalDoc.id, ...goalDoc.data() })));
        setLoadingGoals(false);
      },
      () => {
        setLoadingGoals(false);
        showToast("Unable to load goals. Check your connection.", { type: "error" });
      },
    );

    const scenariosUnsubscribe = onSnapshot(
      collection(db, "users", currentUser.uid, "future_lab_scenarios"),
      (snapshot) => {
        setScenarios(
          snapshot.docs
            .map((scenarioDoc) => ({ id: scenarioDoc.id, ...scenarioDoc.data() }))
            .sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0)),
        );
        setLoadingScenarios(false);
      },
      () => {
        setLoadingScenarios(false);
        showToast("Unable to load saved scenarios.", { type: "error" });
      },
    );

    return () => {
      goalsUnsubscribe();
      scenariosUnsubscribe();
    };
  }, [showToast]);

  const activeGoals = useMemo(
    () =>
      goals.filter((goal) => {
        const saved = Number(goal.savedAmount ?? goal.currentAmount ?? 0);
        const target = Number(goal.targetAmount || 0);
        return target > saved;
      }),
    [goals],
  );

  const baseline = useMemo(() => {
    const selected =
      selectedGoalId === "all"
        ? activeGoals
        : activeGoals.filter((goal) => goal.id === selectedGoalId);

    if (!selected.length) {
      return {
        target: 0,
        saved: 0,
        monthlyPace: 0,
        remaining: 0,
        originalDate: new Date(),
        goals: [],
      };
    }

    let target = 0;
    let saved = 0;
    let monthlyPace = 0;

    selected.forEach((goal) => {
      const goalTarget = Number(goal.targetAmount || 0);
      const goalSaved = Number(goal.savedAmount ?? goal.currentAmount ?? 0);
      const goalRemaining = Math.max(goalTarget - goalSaved, 0);
      target += goalTarget;
      saved += goalSaved;

      let pace = Number(goal.monthlyContribution || 0);
      if (pace <= 0 && goal.deadline) {
        const deadline = new Date(`${goal.deadline}T12:00:00`);
        const months = Math.max(
          1,
          Math.ceil((deadline.getTime() - simulationNow) / (1000 * 60 * 60 * 24 * 30)),
        );
        pace = goalRemaining / months;
      }
      if (pace <= 0) pace = goalRemaining > 0 ? goalRemaining / 24 : 0;
      monthlyPace += pace;
    });

    const remaining = Math.max(target - saved, 0);
    const remainingMonths = monthlyPace > 0 ? Math.ceil(remaining / monthlyPace) : 0;

    return {
      target,
      saved,
      monthlyPace,
      remaining,
      originalDate: remainingMonths > 0 ? addMonths(new Date(), remainingMonths) : new Date(),
      goals: selected,
    };
  }, [activeGoals, selectedGoalId, simulationNow]);

  const maximumExtraSavings = useMemo(
    () => Math.max(50000, Math.ceil(baseline.target / 10 / 1000) * 1000),
    [baseline.target],
  );

  const simulation = useMemo(() => {
    const bonus = Number(bonusDeposit) || 0;
    const surprise = Number(surpriseExpense) || 0;
    const diningBoost = diningCut ? baseline.monthlyPace * 0.2 : 0;
    const hustleBoost = sideHustle ? baseline.monthlyPace * 0.15 : 0;

    const adjustedStartingBalance = Math.max(0, baseline.saved + bonus - surprise);
    const remaining = Math.max(0, baseline.target - adjustedStartingBalance);
    const simulatedMonthlyPace =
      baseline.monthlyPace + Number(extraSavings) + diningBoost + hustleBoost;

    const baselineRemainingMonths =
      baseline.monthlyPace > 0
        ? Math.max(0, Math.ceil(baseline.remaining / baseline.monthlyPace))
        : 0;
    const simulatedRemainingMonths =
      simulatedMonthlyPace > 0
        ? Math.max(0, Math.ceil(remaining / simulatedMonthlyPace))
        : 0;

    const originalDate =
      baselineRemainingMonths > 0
        ? addMonths(new Date(), baselineRemainingMonths)
        : baseline.originalDate;
    const simulatedDate =
      simulatedRemainingMonths > 0
        ? addMonths(new Date(), simulatedRemainingMonths)
        : new Date();

    const fasterDays = daysDifference(originalDate, simulatedDate);

    const projectedCurrent = Array.from({ length: 24 }, (_, index) => {
      const month = index + 1;
      return {
        month,
        current: baseline.saved + baseline.monthlyPace * month,
        simulated: adjustedStartingBalance + simulatedMonthlyPace * month,
      };
    });

    return {
      adjustedStartingBalance,
      remaining,
      simulatedMonthlyPace,
      baselineRemainingMonths,
      simulatedRemainingMonths,
      originalDate,
      simulatedDate,
      fasterDays,
      projectedCurrent,
      monthlyBoost: Number(extraSavings) + diningBoost + hustleBoost,
    };
  }, [
    baseline,
    bonusDeposit,
    surpriseExpense,
    extraSavings,
    diningCut,
    sideHustle,
  ]);

  const totalProjection = useMemo(
    () => [6, 12, 24].map((month) => {
      const row = simulation.projectedCurrent[month - 1];
      return {
        month,
        current: row?.current || baseline.saved,
        simulated: row?.simulated || simulation.adjustedStartingBalance,
      };
    }),
    [baseline.saved, simulation],
  );

  const baselineBarPercent =
    baseline.remaining > 0 ? 100 : 0;
  const simulatedBarPercent =
    baseline.remaining > 0
      ? simulation.fasterDays > 0 &&
        simulation.baselineRemainingMonths > 0 &&
        simulation.simulatedRemainingMonths > 0
        ? Math.max(
            8,
            Math.min(
              100,
              (simulation.simulatedRemainingMonths /
                simulation.baselineRemainingMonths) *
                100,
            ),
          )
        : baselineBarPercent
      : 0;

  if (!user) return <Navigate to="/login" replace />;

  const resetLab = () => {
    setExtraSavings(0);
    setDiningCut(false);
    setSideHustle(false);
    setBonusDeposit("");
    setSurpriseExpense("");
    setScenarioName("");
    showToast("Lab reset to the real baseline.");
  };

  const saveScenario = async () => {
    if (!baseline.goals.length) {
      showToast("Create or select an active goal first.", { type: "error" });
      return;
    }
    if (!scenarioName.trim()) {
      showToast("Enter a scenario name.", { type: "error" });
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await addDoc(
        collection(db, "users", auth.currentUser.uid, "future_lab_scenarios"),
        {
          scenarioName: scenarioName.trim(),
          targetGoalId: selectedGoalId,
          extraMonthlySavings: Number(extraSavings),
          diningCut,
          sideHustle,
          bonusDeposit: Number(bonusDeposit) || 0,
          surpriseExpense: Number(surpriseExpense) || 0,
          timeSavedDays: simulation.fasterDays,
          originalMonthlyPace: baseline.monthlyPace,
          originalCompletionDate: simulation.originalDate.toISOString(),
          simulatedCompletionDate: simulation.simulatedDate.toISOString(),
          simulatedMonthlyPace: simulation.simulatedMonthlyPace,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
        },
      );
      setScenarioName("");
      showToast("Scenario saved to your lab.");
    } catch (error) {
      showToast(error?.message || "Unable to save scenario.", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const loadScenario = (scenario) => {
    setSelectedGoalId(scenario.targetGoalId || "all");
    setExtraSavings(Number(scenario.extraMonthlySavings || 0));
    setDiningCut(Boolean(scenario.diningCut));
    setSideHustle(Boolean(scenario.sideHustle));
    setBonusDeposit(String(scenario.bonusDeposit || ""));
    setSurpriseExpense(String(scenario.surpriseExpense || ""));
    setScenarioName(scenario.scenarioName || "");
    showToast("Scenario loaded into the lab.");
  };

  const deleteScenario = async (scenario) => {
    if (!window.confirm(`Delete "${scenario.scenarioName}"?`)) return;
    try {
      await deleteDoc(
        doc(db, "users", auth.currentUser.uid, "future_lab_scenarios", scenario.id),
      );
      showToast("Scenario deleted.");
    } catch (error) {
      showToast(error?.message || "Unable to delete scenario.", { type: "error" });
    }
  };

  const applyToRealGoal = async () => {
    if (selectedGoalId === "all") {
      showToast("Select one specific goal before applying.", { type: "error" });
      return;
    }
    if (applying) return;
    setApplying(true);
    try {
      await updateDoc(doc(db, "users", auth.currentUser.uid, "goals", selectedGoalId), {
        monthlyContribution: Number(simulation.simulatedMonthlyPace.toFixed(2)),
        updatedAt: serverTimestamp(),
      });
      showToast("Simulated monthly contribution applied to the goal.");
    } catch (error) {
      showToast(error?.message || "Unable to apply this scenario.", { type: "error" });
    } finally {
      setApplying(false);
    }
  };

  if (loadingGoals) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-100" />
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5" />
          <div className="h-[520px] animate-pulse rounded-xl border border-slate-200 bg-slate-100 lg:col-span-7" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Future intelligence</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Future Lab</h1>
        </div>
        <button
          type="button"
          onClick={resetLab}
          className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-sm"
        >
          <span className="flex items-center justify-center gap-2"><RotateCcw className="h-4 w-4" />Reset lab</span>
        </button>
      </header>

      {!activeGoals.length ? (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-lg font-bold text-slate-900">Create a goal to start your simulation</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            Future Lab uses your real goal target, saved amount, monthly pace, and deadline.
          </p>
          <Link
            to="/goals"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1D4ED8] hover:shadow-md"
          >
            Create a goal
          </Link>
        </section>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-5">
              <h2 className="text-lg font-bold text-slate-900">What-if controls</h2>

              <label className="mt-5 block text-sm font-medium text-slate-700">
                Current baseline path
                <select
                  value={selectedGoalId}
                  onChange={(event) => setSelectedGoalId(event.target.value)}
                  className={inputClass}
                >
                  <option value="all">All active goals combined</option>
                  {activeGoals.map((goal) => (
                    <option key={goal.id} value={goal.id}>{goal.title}</option>
                  ))}
                </select>
              </label>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-600">Real monthly pace</p>
                    <p className="mt-2 text-xl font-semibold tabular-nums text-slate-900">{formatPKR(baseline.monthlyPace)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-600">Remaining</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{formatPKR(baseline.remaining)}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600">Original completion: <span className="font-semibold text-slate-900">{formatDate(baseline.originalDate)}</span></p>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="extra-savings" className="text-sm font-medium text-slate-700">Extra monthly savings</label>
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{formatPKR(extraSavings)}</span>
                </div>
                <input
                  id="extra-savings"
                  type="range"
                  min="0"
                  max={maximumExtraSavings}
                  step="500"
                  value={extraSavings}
                  onChange={(event) => setExtraSavings(Number(event.target.value))}
                  className="mt-3 w-full accent-[#2563EB]"
                />
                <div className="mt-1 flex justify-between text-xs text-slate-600"><span>Rs. 0</span><span>{formatPKR(maximumExtraSavings)}</span></div>
              </div>

              <div className="mt-5 grid gap-3">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-300">
                  Cut Dining / Impulse Spending by 20%
                  <input type="checkbox" checked={diningCut} onChange={(event) => setDiningCut(event.target.checked)} className="h-4 w-4 accent-[#2563EB]" />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-300">
                  Side-Hustle Boost +15%
                  <input type="checkbox" checked={sideHustle} onChange={(event) => setSideHustle(event.target.checked)} className="h-4 w-4 accent-[#2563EB]" />
                </label>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">One-time bonus deposit
                  <input type="number" min="0" step="100" value={bonusDeposit} onChange={(event) => setBonusDeposit(event.target.value)} placeholder="Rs. 0" className={inputClass} />
                </label>
                <label className="text-sm font-medium text-slate-700">Surprise expense
                  <input type="number" min="0" step="100" value={surpriseExpense} onChange={(event) => setSurpriseExpense(event.target.value)} placeholder="Rs. 0" className={inputClass} />
                </label>
              </div>

              <label className="mt-5 block text-sm font-medium text-slate-700">Scenario name
                <input value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} placeholder="Example: Faster house savings" className={inputClass} />
              </label>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={saveScenario} disabled={saving} className="h-11 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-sm disabled:opacity-50">
                  <span className="flex items-center justify-center gap-2"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save scenario"}</span>
                </button>
                <button type="button" onClick={applyToRealGoal} disabled={applying || selectedGoalId === "all"} className="h-11 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1D4ED8] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50">
                  {applying ? "Applying..." : "Apply to real goal"}
                </button>
              </div>
              {selectedGoalId === "all" && <p className="mt-2 text-xs text-slate-600">Select one goal to enable Apply to Real Goal.</p>}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-7">
              <h2 className="text-lg font-bold text-slate-900">Projection comparison</h2>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-600">New completion</p>
                  <p className="mt-2 text-base font-bold text-slate-900">{formatDate(simulation.simulatedDate)}</p>
                </article>
                <article className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#059669]">Time saved</p>
                  <p className="mt-2 text-base font-bold text-slate-900">{formatDuration(simulation.fasterDays)}</p>
                </article>
                <article className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-600">Monthly pace</p>
                  <p className="mt-2 text-base font-bold tabular-nums text-slate-900">{formatPKR(simulation.simulatedMonthlyPace)}</p>
                </article>
                <article className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-600">Extra boost</p>
                  <p className="mt-2 text-base font-bold tabular-nums text-slate-900">+{formatPKR(simulation.monthlyBoost)}</p>
                </article>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-slate-700">Current real path</span>
                    <span className="text-xs text-slate-600">{formatDate(baseline.originalDate)}</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-slate-400 transition-[width] duration-700 ease-out" style={{ width: `${baselineBarPercent}%` }} />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-slate-700">Future Lab path</span>
                    <span className="text-xs text-slate-600">{formatDate(simulation.simulatedDate)}</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#2563EB] transition-[width] duration-700 ease-out" style={{ width: `${simulatedBarPercent}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-sm font-medium text-slate-700">Projected balance milestones</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {totalProjection.map((item) => (
                    <article key={item.month} className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-600">{item.month} months</p>
                      <div className="mt-3 space-y-2">
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-slate-600"><span>Current</span><span className="tabular-nums text-slate-700">{formatPKR(item.current)}</span></div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-400 transition-[width] duration-700" style={{ width: `${Math.min(100, (item.current / Math.max(1, baseline.target)) * 100)}%` }} /></div>
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-slate-600"><span>Simulated</span><span className="tabular-nums text-slate-700">{formatPKR(item.simulated)}</span></div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#2563EB] transition-[width] duration-700" style={{ width: `${Math.min(100, (item.simulated / Math.max(1, baseline.target)) * 100)}%` }} /></div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-sm font-medium text-slate-700">24-month projection</p>
                <div className="mt-3 space-y-2">
                  {[6, 12, 18, 24].map((month) => {
                    const row = simulation.projectedCurrent[month - 1];
                    if (!row) return null;
                    const m24 = simulation.projectedCurrent[23];
                    const scaleAmount = Math.max(1, m24?.simulated || 1);
                    const currentWidth = Math.min(100, (row.current / scaleAmount) * 100);
                    const simulatedWidth = Math.min(100, (row.simulated / scaleAmount) * 100);
                    return (
                      <div key={month} className="grid grid-cols-[48px_1fr] items-center gap-3">
                        <span className="text-xs font-medium text-slate-600">M{month}</span>
                        <div className="space-y-1">
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-400 transition-[width] duration-700" style={{ width: `${currentWidth}%` }} /></div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#2563EB] transition-[width] duration-700" style={{ width: `${simulatedWidth}%` }} /></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Stored in Firebase</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Saved lab scenarios</h2>
              </div>
              <TrendingUp className="h-5 w-5 text-slate-500" />
            </div>

            {loadingScenarios ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {[1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-slate-100" />)}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {scenarios.map((scenario) => (
                  <article key={scenario.id} className="rounded-lg border border-slate-200 p-4 transition-all duration-200 hover:border-slate-300 hover:shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate capitalize text-sm font-bold text-slate-900">{scenario.scenarioName}</h3>
                        <p className="mt-1 text-xs text-slate-600">
                          Original: <span className="font-medium tabular-nums text-slate-700">{formatPKR(scenario.originalMonthlyPace ?? baseline.monthlyPace)}</span>
                          {" · "}Simulated: <span className="font-medium tabular-nums text-slate-700">{formatPKR(scenario.simulatedMonthlyPace)}</span>
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#059669]">{formatDuration(Number(scenario.timeSavedDays || 0))}</p>
                      </div>
                      <button type="button" onClick={() => deleteScenario(scenario)} aria-label={`Delete ${scenario.scenarioName}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors duration-200 hover:bg-[#FEF2F2] hover:text-[#DC2626]">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <button type="button" onClick={() => loadScenario(scenario)} className="mt-4 h-9 w-full rounded-lg border border-slate-300 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-400 hover:bg-slate-50">
                      Load into lab
                    </button>
                  </article>
                ))}
                {!scenarios.length && (
                  <p className="rounded-lg border border-slate-200 py-8 text-center text-sm text-slate-600 md:col-span-2">No saved scenarios yet.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
