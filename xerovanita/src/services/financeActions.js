import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "../firebase/config";

const result = (ok, data = null, error = null) => ({ ok, data, error });

const requireUser = () => {
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in to perform this action.");
  return user;
};

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const todayISO = () => new Date().toISOString().slice(0, 10);


export async function createImpulseItem(payload) {
  try {
    const user = requireUser();
    const price = number(payload.price);
    if (!payload.itemName?.trim()) throw new Error("Enter an item name.");
    if (price <= 0) throw new Error("Enter a valid price.");

    const ref = doc(collection(db, "users", user.uid, "impulse_items"));
    await setDoc(ref, {
      itemName: payload.itemName.trim(),
      price,
      category: payload.category || "Shopping",
      linkedGoalId: payload.linkedGoalId || null,
      linkedGoalName: payload.linkedGoalName || "",
      status: "cooling",
      createdAt: serverTimestamp(),
      unlockAt: Date.now() + 24 * 60 * 60 * 1000,
      impactSnapshot: payload.impactSnapshot || {},
      updatedAt: serverTimestamp(),
    });
    return result(true, ref.id);
  } catch (error) {
    return result(false, null, error.message);
  }
}

async function addCategorySpent(batch, uid, category, amount) {
  const ref = doc(db, "users", uid, "budgets", "category-limits");
  const snapshot = await getDoc(ref);
  const data = snapshot.exists() ? snapshot.data() : {};
  const spent = data.spent || {};
  batch.set(
    ref,
    {
      spent: {
        ...spent,
        [category]: number(spent[category]) + number(amount),
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function approveImpulseItem(item) {
  try {
    const user = requireUser();
    if (item.status !== "cooling") throw new Error("This item is no longer in the cooling queue.");

    const batch = writeBatch(db);
    const impulseRef = doc(db, "users", user.uid, "impulse_items", item.id);
    const transactionRef = doc(collection(db, "users", user.uid, "transactions"));

    batch.set(transactionRef, {
      type: "expense",
      amount: number(item.price),
      title: item.itemName,
      place: item.itemName,
      category: item.category || "Shopping",
      date: todayISO(),
      time: new Date().toTimeString().slice(0, 5),
      note: "Purchased through Impulse Shield",
      source: "impulse_shield",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await addCategorySpent(batch, user.uid, item.category || "Shopping", number(item.price));
    batch.update(impulseRef, {
      status: "purchased",
      approvedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function skipImpulseItem(item) {
  try {
    const user = requireUser();
    if (!item.linkedGoalId) throw new Error("Link this item to a goal before funding it.");
    if (item.status !== "cooling") throw new Error("This item is no longer in the cooling queue.");

    const goalRef = doc(db, "users", user.uid, "goals", item.linkedGoalId);
    const goalSnapshot = await getDoc(goalRef);
    if (!goalSnapshot.exists()) throw new Error("The linked goal no longer exists.");

    const goal = goalSnapshot.data();
    const profileRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(profileRef);
    const profileData = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const batch = writeBatch(db);
    const impulseRef = doc(db, "users", user.uid, "impulse_items", item.id);
    const savedField = Object.prototype.hasOwnProperty.call(goal, "savedAmount")
      ? "savedAmount"
      : "currentAmount";
    batch.update(goalRef, {
      [savedField]: number(goal[savedField]) + number(item.price),
      updatedAt: serverTimestamp(),
    });
    batch.update(impulseRef, {
      status: "skipped",
      savedAmount: number(item.price),
      skippedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(profileRef, {
      impulseMoneySaved: number(profileData.impulseMoneySaved) + number(item.price),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

