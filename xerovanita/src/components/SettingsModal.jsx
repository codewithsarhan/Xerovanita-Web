import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Trash2, X } from "lucide-react";
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { auth } from "../firebase/config";
import { deleteUserAccountData } from "../services/dbService";

export default function SettingsModal({ open, onClose }) {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visibility, setVisibility] = useState({ current: false, new: false, confirm: false });
  const [passwordFeedback, setPasswordFeedback] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const hasPasswordProvider = auth.currentUser?.providerData.some(
    (provider) => provider.providerId === "password",
  );

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordFeedback("");
    setPasswordError("");
    if (!hasPasswordProvider) {
      setPasswordError("Google-linked accounts manage passwords through Google.");
      return;
    }
    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    const user = auth.currentUser;
    if (!user?.email) {
      setPasswordError("Password change is unavailable for this account.");
      return;
    }
    setBusy(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setPasswordFeedback("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      const messages = {
        "auth/invalid-credential": "Current password is incorrect.",
        "auth/wrong-password": "Current password is incorrect.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/requires-recent-login": "Please sign in again before changing your password.",
      };
      setPasswordError(messages[error.code] || "Unable to change password.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-11 text-sm text-slate-900 outline-none transition-all duration-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15";
  const passwordField = (label, value, setter, visibleKey, autocomplete) => (
    <label className="mt-3 block text-sm font-medium text-slate-700">
      {label}
      <div className="relative mt-1.5">
        <input
          required
          type={visibility[visibleKey] ? "text" : "password"}
          value={value}
          onChange={(event) => setter(event.target.value)}
          autoComplete={autocomplete}
          className={inputClass}
        />
        <button
          type="button"
          aria-label={visibility[visibleKey] ? "Hide password" : "Show password"}
          onClick={() => setVisibility((current) => ({ ...current, [visibleKey]: !current[visibleKey] }))}
          className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-md text-slate-500 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900"
        >
          {visibility[visibleKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </label>
  );

  const deleteAction = async (event) => {
    event.preventDefault();
    setDeleteError("");
    if (deleteConfirmation !== "DELETE") {
      setDeleteError('Type "DELETE" to confirm.');
      return;
    }
    const user = auth.currentUser;
    if (!user) {
      setDeleteError("Your session has expired. Please sign in again.");
      return;
    }
    setBusy(true);
    try {
      if (hasPasswordProvider) {
        if (!deletePassword) throw Object.assign(new Error("Password required"), { code: "auth/requires-recent-login" });
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, deletePassword));
      }
      const deleted = await deleteUserAccountData();
      if (!deleted.ok) throw new Error(deleted.error);
      await deleteUser(user);
      onClose();
      navigate("/login", { replace: true });
    } catch (error) {
      setDeleteError(error.code === "auth/invalid-credential" || error.code === "auth/wrong-password"
        ? "Password is incorrect."
        : error.code === "auth/requires-recent-login"
          ? "Enter your password and try again."
          : "Unable to delete account.");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="relative max-h-[calc(100vh-2rem)] w-full max-w-md scale-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 opacity-100 shadow-2xl transition-all duration-200 ease-out">
        <div className="flex items-center justify-between pr-10">
          <h2 className="text-lg font-bold text-slate-900">Account settings</h2>
        </div>
        <button type="button" aria-label="Close settings" onClick={onClose} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"><X className="h-4 w-4" /></button>

        <form onSubmit={changePassword} className="mt-5 border-b border-slate-200 pb-6">
          <h3 className="text-sm font-semibold text-slate-900">Change password</h3>
          {!hasPasswordProvider && <p className="mt-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm text-[#2563EB]">Google-linked accounts manage passwords through Google.</p>}
          {passwordError && <p className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#DC2626]">{passwordError}</p>}
          {passwordFeedback && <p className="mt-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm text-[#059669]">{passwordFeedback}</p>}
          {passwordField("Current password", currentPassword, setCurrentPassword, "current", "current-password")}
          {passwordField("New password", newPassword, setNewPassword, "new", "new-password")}
          {passwordField("Confirm new password", confirmPassword, setConfirmPassword, "confirm", "new-password")}
          <span className={`mt-1 block text-xs ${newPassword.length >= 8 ? "text-[#059669]" : "text-slate-500"}`}>{newPassword.length}/8 minimum characters</span>
          <button disabled={busy || !hasPasswordProvider} type="submit" className="mt-4 h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-all duration-200 hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50">Update password</button>
        </form>

        <section className="mt-5">
          <h3 className="text-sm font-semibold text-[#DC2626]">Danger zone</h3>
          <p className="mt-1 text-sm text-slate-500">Permanently remove your account and saved financial data.</p>
          {!deleteOpen ? (
            <button type="button" onClick={() => setDeleteOpen(true)} className="mt-4 h-10 rounded-lg border border-[#FECACA] bg-white px-4 text-sm font-medium text-[#DC2626] transition-all duration-200 hover:bg-[#FEF2F2]"><span className="flex items-center gap-2"><Trash2 className="h-4 w-4" />Delete account</span></button>
          ) : (
            <form onSubmit={deleteAction} className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4">
              {deleteError && <p className="mb-3 text-sm text-[#DC2626]">{deleteError}</p>}
              <label className="block text-sm font-medium text-slate-700">Type DELETE<input required value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none" /></label>
              {hasPasswordProvider && <label className="mt-3 block text-sm font-medium text-slate-700">Password<div className="relative mt-1.5"><input type={showDeletePassword ? "text" : "password"} value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-11 text-sm text-slate-900 outline-none" /><button type="button" aria-label={showDeletePassword ? "Hide password" : "Show password"} onClick={() => setShowDeletePassword((visible) => !visible)} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900">{showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>}
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => setDeleteOpen(false)} className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700">Cancel</button>
                <button disabled={busy} type="submit" className="h-10 rounded-lg bg-[#DC2626] px-4 text-sm font-medium text-white disabled:opacity-50">Permanently delete</button>
              </div>
            </form>
          )}
        </section>
      </section>
    </div>,
    document.body,
  );
}
