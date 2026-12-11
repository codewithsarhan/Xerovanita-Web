import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";
const FinanceContext = createContext(null);

const defaultUserData = () => ({
  profile: { name: "", email: "", currency: "PKR", monthlyBudgetLimit: 50000 },
  splitRatio: { needs: 50, wants: 30, savings: 20 },
  transactions: [],
  goals: [],
});

export function FinanceProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [data, setData] = useState(defaultUserData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          setLoading(true);
          const snap = await getDoc(doc(db, "users", user.uid));
          const saved = snap.exists() ? snap.data() : defaultUserData();
          if (!snap.exists()) {
            await setDoc(doc(db, "users", user.uid), {
              ...saved,
              profile: {
                name: user.displayName || "Xerovanita User",
                email: user.email || "",
              },
            });
          }
          setData({
            ...defaultUserData(),
            ...saved,
            profile: {
              name: user.displayName || saved.profile?.name || "Xerovanita User",
              email: user.email || saved.profile?.email || "",
            },
          });
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const persist = async (nextData) => {
    setData(nextData);
    if (firebaseUser) {
      await setDoc(doc(db, "users", firebaseUser.uid), nextData, { merge: true });
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const addTransaction = (transaction) =>
    persist({
      ...data,
      transactions: [
        { ...transaction, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) },
        ...data.transactions,
      ],
    });

  const deleteTransaction = (id) =>
    persist({ ...data, transactions: data.transactions.filter((item) => item.id !== id) });

  const updateTransaction = (id, updates) =>
    persist({
      ...data,
      transactions: data.transactions.map((item) =>
        item.id === id ? { ...item, ...updates } : item,
      ),
    });

  const saveSplitRatio = (splitRatio) => persist({ ...data, splitRatio });

  const updateProfile = (profile) =>
    persist({ ...data, profile: { ...data.profile, ...profile } });

  const addGoal = (goal) =>
    persist({
      ...data,
      goals: [
        ...data.goals,
        { ...goal, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), createdAt: new Date().toISOString().slice(0, 10) },
      ],
    });

  const addGoalDeposit = (id, amount) =>
    persist({
      ...data,
      goals: data.goals.map((goal) =>
        goal.id === id ? { ...goal, savedAmount: Number(goal.savedAmount) + Number(amount) } : goal,
      ),
    });

  const deleteGoal = (id) =>
    persist({ ...data, goals: data.goals.filter((goal) => goal.id !== id) });

  const updateGoal = (id, updates) =>
    persist({
      ...data,
      goals: data.goals.map((goal) => (goal.id === id ? { ...goal, ...updates } : goal)),
    });

  const value = {
      data,
      user: firebaseUser,
      loading,
      logout,
      addTransaction,
      deleteTransaction,
      updateTransaction,
      saveSplitRatio,
      updateProfile,
      addGoal,
      addGoalDeposit,
      deleteGoal,
      updateGoal,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance must be used inside FinanceProvider");
  return context;
};
