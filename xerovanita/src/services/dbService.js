import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "../firebase/config";

const result = (ok, data = null, error = null) => ({ ok, data, error });

const requireUser = () => {
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in to perform this action.");
  return user;
};

export async function createOrMergeUserProfile(fullName, username) {
  try {
    const user = requireUser();
    const normalizedUsername = username?.trim().toLowerCase();
    await setDoc(
      doc(db, "users", user.uid),
      {
        uid: user.uid,
        fullName: fullName?.trim() || user.displayName || "Xerovanita User",
        username: normalizedUsername || "",
        email: user.email || "",
        currency: "PKR",
        monthlyBudget: 0,
        impulseMoneySaved: 0,
        savedMoneyBalance: 0,
        savedMoneyAdded: 0,
        savedMoneyWithdrawn: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    if (normalizedUsername) {
      await setDoc(
        doc(db, "usernames", normalizedUsername),
        { uid: user.uid, createdAt: serverTimestamp() },
        { merge: true },
      );
    }
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function isUsernameTaken(username) {
  try {
    const normalized = username.trim().toLowerCase();
    const snap = await getDoc(doc(db, "usernames", normalized));
    return result(true, snap.exists());
  } catch (error) {
    return result(false, null, error.message);
  }
}

export function subscribeToUserProfile(callback, onError) {
  const user = auth.currentUser;
  if (!user) return () => {};
  return onSnapshot(
    doc(db, "users", user.uid),
    (snap) => callback(snap.exists() ? snap.data() : null),
    onError,
  );
}

export function subscribeToSubcollection(name, callback, onError) {
  const user = auth.currentUser;
  if (!user) return () => {};
  return onSnapshot(collection(db, "users", user.uid, name), (snap) => {
    callback(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export async function addSubcollectionDocument(name, data) {
  try {
    const user = requireUser();
    const docRef = await addDoc(collection(db, "users", user.uid, name), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return result(true, docRef.id);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function setSubcollectionDocument(name, id, data) {
  try {
    const user = requireUser();
    await setDoc(doc(db, "users", user.uid, name, id), {
      ...data,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function updateSubcollectionDocument(name, id, data) {
  try {
    const user = requireUser();
    await updateDoc(doc(db, "users", user.uid, name, id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function deleteSubcollectionDocument(name, id) {
  try {
    const user = requireUser();
    await deleteDoc(doc(db, "users", user.uid, name, id));
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function updateUserProfile(data) {
  try {
    const user = requireUser();
    await updateDoc(doc(db, "users", user.uid), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function addSavingsEntry(amount, note = "Manual savings") {
  try {
    const user = requireUser();
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Enter a valid savings amount.");
    }

    const profileRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(profileRef);
    const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const currentBalance = numberValue(profile.savedMoneyBalance);
    const batch = writeBatch(db);
    const entryRef = doc(collection(db, "users", user.uid, "savings"));

    batch.set(profileRef, {
      savedMoneyBalance: currentBalance + parsedAmount,
      savedMoneyAdded: numberValue(profile.savedMoneyAdded) + parsedAmount,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    batch.set(entryRef, {
      type: "add",
      amount: parsedAmount,
      note: note.trim() || "Manual savings",
      date: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function withdrawSavingsEntry(amount, note = "Savings withdrawal") {
  try {
    const user = requireUser();
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Enter a valid withdrawal amount.");
    }

    const profileRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(profileRef);
    const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const currentBalance = numberValue(profile.savedMoneyBalance);
    if (parsedAmount > currentBalance) {
      throw new Error("Withdrawal amount is more than your saved money.");
    }

    const batch = writeBatch(db);
    const entryRef = doc(collection(db, "users", user.uid, "savings"));
    batch.set(profileRef, {
      savedMoneyBalance: currentBalance - parsedAmount,
      savedMoneyWithdrawn: numberValue(profile.savedMoneyWithdrawn) + parsedAmount,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    batch.set(entryRef, {
      type: "withdraw",
      amount: parsedAmount,
      note: note.trim() || "Savings withdrawal",
      date: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function updateSavingsEntry(entryId, updates) {
  try {
    const user = requireUser();
    const entryRef = doc(db, "users", user.uid, "savings", entryId);
    const entrySnapshot = await getDoc(entryRef);
    if (!entrySnapshot.exists()) throw new Error("Savings receipt no longer exists.");

    const entry = entrySnapshot.data();
    if (entry.type !== "add" && entry.type !== "withdraw") {
      throw new Error("This savings receipt cannot be edited.");
    }

    const nextAmount = numberValue(updates.amount);
    if (nextAmount <= 0) throw new Error("Enter a valid savings amount.");
    const nextNote = String(updates.note || "").trim();
    const oldEffect = entry.type === "withdraw" ? -numberValue(entry.amount) : numberValue(entry.amount);
    const nextEffect = entry.type === "withdraw" ? -nextAmount : nextAmount;
    const delta = nextEffect - oldEffect;

    const profileRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(profileRef);
    const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const nextBalance = numberValue(profile.savedMoneyBalance) + delta;
    if (nextBalance < 0) throw new Error("This update would make saved money negative.");

    const batch = writeBatch(db);
    batch.update(entryRef, {
      amount: nextAmount,
      note: nextNote || (entry.type === "withdraw" ? "Savings withdrawal" : "Manual savings"),
      date: updates.date || entry.date || new Date().toISOString().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
    batch.set(profileRef, {
      savedMoneyBalance: increment(delta),
      [entry.type === "withdraw" ? "savedMoneyWithdrawn" : "savedMoneyAdded"]: increment(nextAmount - numberValue(entry.amount)),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function deleteSavingsEntry(entryId) {
  try {
    const user = requireUser();
    const entryRef = doc(db, "users", user.uid, "savings", entryId);
    const entrySnapshot = await getDoc(entryRef);
    if (!entrySnapshot.exists()) throw new Error("Savings receipt no longer exists.");

    const entry = entrySnapshot.data();
    if (entry.type !== "add" && entry.type !== "withdraw") {
      throw new Error("This savings receipt cannot be deleted.");
    }

    const amount = numberValue(entry.amount);
    const profileRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(profileRef);
    const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const delta = entry.type === "withdraw" ? amount : -amount;
    const nextBalance = numberValue(profile.savedMoneyBalance) + delta;
    if (nextBalance < 0) throw new Error("Deleting this receipt would make saved money negative.");

    const batch = writeBatch(db);
    batch.delete(entryRef);
    batch.set(profileRef, {
      savedMoneyBalance: increment(delta),
      [entry.type === "withdraw" ? "savedMoneyWithdrawn" : "savedMoneyAdded"]: increment(-amount),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

export async function fundGoalFromSavings(goalId, amount) {
  try {
    const user = requireUser();
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Enter a valid deposit.");
    }

    const profileRef = doc(db, "users", user.uid);
    const goalRef = doc(db, "users", user.uid, "goals", goalId);
    const [profileSnapshot, goalSnapshot] = await Promise.all([
      getDoc(profileRef),
      getDoc(goalRef),
    ]);
    if (!goalSnapshot.exists()) throw new Error("Goal not found.");

    const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const goal = goalSnapshot.data();
    const currentBalance = numberValue(profile.savedMoneyBalance);
    if (parsedAmount > currentBalance) {
      throw new Error("You do not have enough saved money.");
    }

    const savedField = Object.prototype.hasOwnProperty.call(goal, "savedAmount")
      ? "savedAmount"
      : "currentAmount";
    const batch = writeBatch(db);
    const entryRef = doc(collection(db, "users", user.uid, "savings"));
    batch.set(profileRef, {
      savedMoneyBalance: currentBalance - parsedAmount,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    batch.update(goalRef, {
      [savedField]: numberValue(goal[savedField]) + parsedAmount,
      updatedAt: serverTimestamp(),
    });
    batch.set(entryRef, {
      type: "goal",
      amount: parsedAmount,
      note: goal.title || "Goal deposit",
      goalId,
      date: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export async function deleteUserAccountData() {
  try {
    const user = requireUser();
    const subcollections = ["transactions", "goals", "budgets", "subscriptions", "savings", "future_plans", "reflections"];
    for (const name of subcollections) {
      const snapshot = await getDocs(collection(db, "users", user.uid, name));
      await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
    }
    const profileSnap = await getDoc(doc(db, "users", user.uid));
    if (profileSnap.exists()) {
      const username = profileSnap.data().username;
      if (username) await deleteDoc(doc(db, "usernames", username));
    }
    await deleteDoc(doc(db, "users", user.uid));
    return result(true);
  } catch (error) {
    return result(false, null, error.message);
  }
}
