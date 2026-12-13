import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase/config";
import {
  addSubcollectionDocument,
  deleteSubcollectionDocument,
  setSubcollectionDocument,
  updateSubcollectionDocument,
  updateUserProfile,
  subscribeToSubcollection,
  subscribeToUserProfile,
} from "../services/dbService";
const FinanceContext = createContext(null);

const defaultUserData = () => ({
  profile: { name: "", email: "", currency: "PKR", monthlyBudgetLimit: 0, impulseMoneySaved: 0 },
  splitRatio: { needs: 50, wants: 30, savings: 20 },
  transactions: [],
  goals: [],
  subscriptions: [],
  impulseItems: [],
  categoryLimits: {},
});

export function FinanceProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [data, setData] = useState(defaultUserData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let dataUnsubscribers = [];
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      dataUnsubscribers.forEach((unsubscribeItem) => unsubscribeItem());
      dataUnsubscribers = [];
      setFirebaseUser(user);
      if (user) {
        setLoading(true);
        dataUnsubscribers.push(subscribeToUserProfile((profile) => {
          setData((current) => ({
            ...current,
            profile: {
              name: profile?.fullName || user.displayName || "Xerovanita User",
              fullName: profile?.fullName || user.displayName || "Xerovanita User",
              username: profile?.username || "",
              email: profile?.email || user.email || "",
              currency: profile?.currency || "PKR",
              monthlyBudgetLimit: Number(profile?.monthlyBudget || 0),
              impulseMoneySaved: Number(profile?.impulseMoneySaved || 0),
            },
          }));
          setLoading(false);
        }));
        ["transactions", "goals", "budgets", "subscriptions", "impulse_items", "reflections"].forEach((name) => {
          if (["transactions", "goals", "budgets", "subscriptions", "impulse_items"].includes(name)) {
            dataUnsubscribers.push(subscribeToSubcollection(name, (items) => {
              if (name === "budgets") {
                const split = items.find((item) => item.id === "income-split");
                const categoryLimits = items.find((item) => item.id === "category-limits");
                setData((current) => ({
                  ...current,
                  splitRatio: split ? {
                    needs: Number(split.needs),
                    wants: Number(split.wants),
                    savings: Number(split.savings),
                  } : current.splitRatio,
                  categoryLimits: categoryLimits?.limits || {},
                }));
              } else if (name === "impulse_items") {
                setData((current) => ({ ...current, impulseItems: items }));
              } else {
                setData((current) => ({ ...current, [name]: items }));
              }
              setLoading(false);
            }));
          }
        });
      } else {
        setData(defaultUserData());
        setLoading(false);
      }
    });
    return () => {
      dataUnsubscribers.forEach((unsubscribeItem) => unsubscribeItem());
      unsubscribe();
    };
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  const addTransaction = (transaction) => addSubcollectionDocument("transactions", transaction);

  const deleteTransaction = (id) => deleteSubcollectionDocument("transactions", id);

  const updateTransaction = (id, updates) =>
    updateSubcollectionDocument("transactions", id, updates);

  const saveSplitRatio = (splitRatio) =>
    setSubcollectionDocument("budgets", "income-split", splitRatio);

  const updateProfile = (profile) =>
    updateUserProfile({
      monthlyBudget: Number(profile.monthlyBudgetLimit ?? profile.monthlyBudget ?? 0),
    });

  const addGoal = (goal) => addSubcollectionDocument("goals", goal);

  const addGoalDeposit = (id, amount) => {
    const goal = data.goals.find((item) => item.id === id);
    if (!goal) return Promise.resolve({ ok: false, error: "Goal not found." });
    return updateSubcollectionDocument("goals", id, {
      savedAmount: Number(goal.savedAmount) + Number(amount),
    });
  };

  const deleteGoal = (id) => deleteSubcollectionDocument("goals", id);

  const updateGoal = (id, updates) =>
    updateSubcollectionDocument("goals", id, updates);

  const addSubscription = (subscription) =>
    addSubcollectionDocument("subscriptions", subscription);

  const deleteSubscription = (id) =>
    deleteSubcollectionDocument("subscriptions", id);

  const saveCategoryLimits = (limits) =>
    setSubcollectionDocument("budgets", "category-limits", { limits });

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
      addSubscription,
      deleteSubscription,
      saveCategoryLimits,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance must be used inside FinanceProvider");
  return context;
};
