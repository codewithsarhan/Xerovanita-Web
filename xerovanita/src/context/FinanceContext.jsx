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
  addSavingsEntry,
  withdrawSavingsEntry,
  updateSavingsEntry,
  deleteSavingsEntry,
  fundGoalFromSavings,
} from "../services/dbService";
const FinanceContext = createContext(null);

const defaultUserData = () => ({
  profile: { name: "", email: "", currency: "PKR", monthlyBudgetLimit: 0, impulseMoneySaved: 0, savedMoneyBalance: 0, savedMoneyAdded: 0, savedMoneyWithdrawn: 0 },
  splitRatio: { needs: 50, wants: 30, savings: 20 },
  transactions: [],
  goals: [],
  subscriptions: [],
  savings: [],
  futurePlans: [],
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
              savedMoneyBalance: Number(profile?.savedMoneyBalance || 0),
              savedMoneyAdded: Number(profile?.savedMoneyAdded || 0),
              savedMoneyWithdrawn: Number(profile?.savedMoneyWithdrawn || 0),
            },
          }));
          setLoading(false);
        }));
        ["transactions", "goals", "budgets", "subscriptions", "savings", "future_plans", "reflections"].forEach((name) => {
          if (["transactions", "goals", "budgets", "subscriptions", "savings", "future_plans"].includes(name)) {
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
    return fundGoalFromSavings(id, amount);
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

  const addFuturePlan = (plan) =>
    addSubcollectionDocument("future_plans", plan);

  const deleteFuturePlan = (id) =>
    deleteSubcollectionDocument("future_plans", id);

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
      addSavingsEntry,
      withdrawSavingsEntry,
      updateSavingsEntry,
      deleteSavingsEntry,
      addFuturePlan,
      deleteFuturePlan,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance must be used inside FinanceProvider");
  return context;
};
