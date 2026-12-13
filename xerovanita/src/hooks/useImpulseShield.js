import { useMemo } from "react";
import { useFinance } from "../context/FinanceContext";

export function useImpulseShield() {
  const { data, loading } = useFinance();

  const coolingItems = useMemo(
    () => (data.impulseItems || []).filter((item) => item.status === "cooling"),
    [data.impulseItems],
  );
  const skippedItems = useMemo(
    () => (data.impulseItems || []).filter((item) => item.status === "skipped"),
    [data.impulseItems],
  );
  const totalSaved = useMemo(
    () => skippedItems.reduce((sum, item) => sum + Number(item.savedAmount || item.price || 0), 0),
    [skippedItems],
  );

  return { coolingItems, skippedItems, totalSaved, itemsResisted: skippedItems.length, loading };
}
