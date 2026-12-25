// src/features/auth/PaymentSecurityGateModal.tsx
import { useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthState } from "../../context/AuthContext";

type PaymentSecurityGateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onProceedToPayment: () => void;
  isProcessing?: boolean;
};

export function PaymentSecurityGateModal({
  isOpen,
  onClose,
  onProceedToPayment,
  isProcessing = false,
}: PaymentSecurityGateModalProps) {
  const { user } = useAuthState();
  const location = useLocation();

  // Prevent background scrolling and support Escape key when modal is active
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isProcessing) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow || "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isProcessing, onClose]);

  const getAuthRedirectPath = useCallback(
    (targetPage: "login" | "register") => {
      const currentPath = encodeURIComponent(
        `${location.pathname}${location.search}`,
      );
      return `/${targetPage}?redirect=${currentPath}`;
    },
    [location.pathname, location.search],
  );

  if (!isOpen) return null;

  return (
    <section
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 dark:bg-slate-950/80 backdrop-blur-md transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-gate-title"
    >
      {/* Click outside backdrop to close */}
      <section
        className="absolute inset-0"
        onClick={() => {
          if (!isProcessing) onClose();
        }}
        aria-hidden="true"
      />

      <section className="w-full max-w-md p-6 sm:p-8 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 transition-colors">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          aria-label="Close safety gate"
          className="absolute top-4 right-4 text-gray-400 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 transition p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 cursor-pointer"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        {/* Security Shield Visual Anchor */}
        <section className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-500/20 mb-4">
          <svg
            className="h-6 w-6 text-blue-600 dark:text-blue-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
        </section>

        <h3
          id="security-gate-title"
          className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-2 tracking-tight"
        >
          {user ? "Secure Checkout Authorization" : "Authentication Required"}
        </h3>

        <p className="text-sm text-gray-500 dark:text-slate-400 text-center mb-6 leading-relaxed">
          {user
            ? `Verified account detected (${user.email}). Click below to finalize billing routes and transfer your funds to centralized escrow pools.`
            : "You must be logged in to securely lock inventory allocations, claim multi-vendor cart profiles, and authorize node payments safely."}
        </p>

        <section className="space-y-3">
          {user ? (
            /* FLOW A: USER IS AUTHENTICATED -> TRIGGER RESOLUTION CALLBACK */
            <button
              type="button"
              onClick={onProceedToPayment}
              disabled={isProcessing}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold rounded-xl tracking-wide transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {isProcessing
                  ? "Authorizing Payment..."
                  : "Confirm & Complete Payment"}
              </span>
              {!isProcessing && (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              )}
            </button>
          ) : (
            /* FLOW B: USER IS GUEST -> REDIRECT VIA CLIENT ROUTER */
            <>
              <Link
                to={getAuthRedirectPath("login")}
                onClick={onClose}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl tracking-wide transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center text-center"
              >
                Sign In to Existing Account
              </Link>
              <section className="relative flex py-2 items-center">
                <section className="grow border-t border-gray-200 dark:border-slate-800" />
                <span className="shrink mx-4 text-gray-400 dark:text-slate-500 text-xs uppercase tracking-widest font-medium">
                  or
                </span>
                <section className="grow border-t border-gray-200 dark:border-slate-800" />
              </section>
              <Link
                to={getAuthRedirectPath("register")}
                onClick={onClose}
                className="w-full py-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 text-gray-900 dark:text-slate-200 font-semibold rounded-xl tracking-wide transition-all flex items-center justify-center text-center"
              >
                Create a Security Account
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="w-full py-3 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200 disabled:opacity-50 transition font-medium text-center block pt-2 cursor-pointer"
          >
            Cancel and Review Order
          </button>
        </section>
      </section>
    </section>
  );
}