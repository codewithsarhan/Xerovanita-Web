import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { Link } from "react-router-dom";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback((message, options = {}) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setToast({
      id: Date.now(),
      type: options.type || "success",
      title: options.title || (options.type === "error" ? "Something went wrong" : "Saved successfully"),
      message,
      actionLabel: options.actionLabel || "",
      actionTo: options.actionTo || "",
    });
    timerRef.current = window.setTimeout(() => setToast(null), options.duration || 4200);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {toast && (
        <div className="fixed right-4 top-20 z-[80] w-[calc(100%-2rem)] max-w-sm animate-[toast-in_220ms_ease-out]" role={toast.type === "error" ? "alert" : "status"}>
          <div className={`rounded-xl border bg-white p-4 shadow-xl ${toast.type === "error" ? "border-[#FECACA]" : "border-[#A7F3D0]"}`}>
            <div className="flex items-start gap-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${toast.type === "error" ? "bg-[#FEF2F2] text-[#DC2626]" : "bg-[#ECFDF5] text-[#059669]"}`}>
                {toast.type === "error" ? <CircleAlert className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{toast.title}</p>
                <p className="mt-1 text-sm leading-5 text-slate-600">{toast.message}</p>
                {toast.actionLabel && toast.actionTo && (
                  <Link
                    to={toast.actionTo}
                    onClick={hideToast}
                    className="mt-3 inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-400 hover:bg-slate-50"
                  >
                    {toast.actionLabel}
                  </Link>
                )}
              </div>
              <button type="button" onClick={hideToast} aria-label="Close notification" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
