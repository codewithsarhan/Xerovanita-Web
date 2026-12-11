import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, updateProfile } from "firebase/auth";
import { Eye, EyeOff } from "lucide-react";
import { auth, googleProvider } from "../firebase/config";
import { createOrMergeUserProfile, isUsernameTaken } from "../services/dbService";

const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const usernamePattern = /^[a-z0-9_]{3,20}$/;

export default function Auth({ initialMode = "signin" }) {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const friendlyError = (err) => ({
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Password must contain at least 8 characters.",
  }[err.code] || "Unable to complete authentication. Please try again.");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();
    if (!emailPattern.test(normalizedEmail)) return setError("Enter a valid email address.");
    if (mode === "signup") {
      if (!fullName.trim()) return setError("Please enter your full name.");
      if (!usernamePattern.test(normalizedUsername)) return setError("Username must be 3–20 characters using lowercase letters, numbers, and underscores.");
      if (password.length < 8) return setError("Password must contain at least 8 characters.");
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const taken = await isUsernameTaken(normalizedUsername);
        if (!taken.ok) throw new Error(taken.error);
        if (taken.data) return setError("This username is already taken. Choose another.");
        const result = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await updateProfile(result.user, { displayName: fullName.trim() });
        const persisted = await createOrMergeUserProfile(fullName.trim(), normalizedUsername);
        if (!persisted.ok) throw new Error(persisted.error);
      } else {
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = async () => {
    setError("");
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      let base = (result.user.email?.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
      if (base.length < 3) base = `user_${base || "1"}`.slice(0, 20);
      let candidate = base;
      for (let index = 1; index < 100; index += 1) {
        const taken = await isUsernameTaken(candidate);
        if (taken.ok && !taken.data) break;
        candidate = `${base.slice(0, 17)}_${index}`;
      }
      const persisted = await createOrMergeUserProfile(result.user.displayName || "Xerovanita User", candidate);
      if (!persisted.ok) throw new Error(persisted.error);
      navigate("/dashboard");
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-11 text-sm text-slate-900 outline-none transition-all duration-200 placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";

  return (
    <main className="grid min-h-[calc(100vh-145px)] place-items-center bg-[#F8FAFC] px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-8">
        <div className="text-center">
          <span className="inline-grid h-10 w-10 place-items-center rounded-lg bg-[#2563EB] text-sm font-bold text-white">X</span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        </div>
        <div className="mt-6 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button type="button" onClick={() => { setMode("signin"); setError(""); }} className={`h-9 rounded-md text-sm font-medium transition-all duration-150 ${mode === "signin" ? "bg-white text-[#2563EB] shadow-sm" : "text-slate-600"}`}>Sign in</button>
          <button type="button" onClick={() => { setMode("signup"); setError(""); }} className={`h-9 rounded-md text-sm font-medium transition-all duration-150 ${mode === "signup" ? "bg-white text-[#2563EB] shadow-sm" : "text-slate-600"}`}>Create account</button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {error && <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#DC2626]">{error}</p>}
          {mode === "signup" && (
            <>
              <label className="block text-sm font-medium text-slate-700">Full name<input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className={inputClass} /></label>
              <label className="block text-sm font-medium text-slate-700">Username<input required maxLength="20" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} autoComplete="username" className={inputClass} /><span className={`mt-1 block text-xs ${username.length >= 3 ? "text-emerald-600" : "text-slate-500"}`}>{username.length}/20 · lowercase letters, numbers, underscores</span></label>
            </>
          )}
          <label className="block text-sm font-medium text-slate-700">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Password
            <div className="relative">
              <input required type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} className={inputClass} />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)} className="absolute right-1 top-[calc(0.375rem+1px)] grid h-8 w-8 place-items-center rounded-md text-slate-500 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === "signup" && <span className={`mt-1 block text-xs ${password.length >= 8 ? "text-emerald-600" : "text-slate-500"}`}>{password.length}/8 minimum characters</span>}
          </label>
          <button disabled={busy} type="submit" className="h-10 w-full rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-150 hover:bg-[#1D4ED8] disabled:opacity-50">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
          <button disabled={busy} type="button" onClick={googleLogin} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-all duration-150 hover:border-slate-400">Continue with Google</button>
        </form>
      </section>
    </main>
  );
}
