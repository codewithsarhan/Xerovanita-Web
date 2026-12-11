import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../firebase/config";

export default function Auth() {
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      if (mode === "signup") {
        if (!name.trim()) {
          setError("Please enter a username.");
          return;
        }
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate("/dashboard");
    } catch (err) {
      const messages = {
        "auth/email-already-in-use": "This email is already registered.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/weak-password": "Password must contain at least 6 characters.",
        "auth/user-not-found": "No account exists with this email.",
      };
      setError(messages[err.code] || "Unable to complete authentication. Please try again.");
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-145px)] place-items-center px-4 py-12">
      <section className="w-full max-w-md rounded-xl border-[1.5px] border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(16,78,99,0.08)] sm:p-8">
        {/* INSERT YOUR LOGO IMAGE PATH HERE */}
        <img src="/logo.png" alt="Xerovanita Logo" className="mx-auto h-12 w-12 rounded-xl object-contain" />
        <h1 className="mt-4 text-center text-xl font-semibold text-[#1E293B]">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <div className="mt-6 grid grid-cols-2 rounded-md bg-[#F8FAFC] p-1">
          <button onClick={() => { setMode("signin"); setError(""); }} className={`rounded-md px-3 py-2 text-sm ${mode === "signin" ? "bg-white text-[#10B981]" : "text-[#64748B]"}`}>Sign In</button>
          <button onClick={() => { setMode("signup"); setError(""); }} className={`rounded-md px-3 py-2 text-sm ${mode === "signup" ? "bg-white text-[#10B981]" : "text-[#64748B]"}`}>Create Account</button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {error && <p className="rounded-md border border-[#FECDD3] bg-[#FFE4E6] px-3 py-2.5 text-sm text-[#E11D48]">{error}</p>}
          {mode === "signup" && <label className="block text-sm text-[#64748B]">Username<input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 text-[#1E293B] outline-none focus:border-[#10B981]" /></label>}
          <label className="block text-sm text-[#64748B]">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 text-[#1E293B] outline-none focus:border-[#10B981]" /></label>
          <label className="block text-sm text-[#64748B]">Password<input required minLength="6" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border-[1.5px] border-[#E2E8F0] px-3 py-2.5 text-[#1E293B] outline-none focus:border-[#10B981]" /></label>
          <button type="submit" className="w-full rounded-lg bg-[#102A43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164E63]">{mode === "signin" ? "Sign In" : "Create Account"}</button>
        </form>
      </section>
    </main>
  );
}
