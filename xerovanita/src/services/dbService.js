import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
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

export async function deleteUserAccountData() {
  try {
    const user = requireUser();
    const subcollections = ["transactions", "goals", "budgets", "subscriptions", "reflections"];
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
