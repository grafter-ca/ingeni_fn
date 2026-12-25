import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Input } from "../components/ui/Input";
import { useAuthActions, useAuthState } from "../context/AuthContext";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

const IngeniLogo: React.FC = () => (
  <Link to="/" className="inline-flex flex-col items-center gap-2.5 select-none group">
    <section className="w-20 h-20 rounded-full overflow-hidden bg-white dark:bg-white/4 border border-zinc-200 dark:border-white/10 p-1 shadow-md">
      <img
        src="/ingeni-logo-2.png"
        alt="Ingeni Market Logo"
        width="44"
        height="44"
        fetchPriority="high"
        className="w-full h-full object-contain"
      />
    </section>
    <section className="flex flex-col leading-none">
      <span className="block text-lg font-extrabold tracking-widest uppercase font-mono text-zinc-900 dark:text-white leading-none">
        Ingeni  Portal
      </span>
      <span className="block text-[10px] font-medium tracking-widest uppercase font-mono text-zinc-500 dark:text-gray-400 leading-none">Market Place</span>
    </section>
  </Link>
);

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthActions();
  const { user, isLoading } = useAuthState();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const redirectBasedOnRole = useCallback(
    (role?: string) => {
      const from = (location.state as { from?: { pathname?: string } } | null)
        ?.from?.pathname;
      if (from && from !== "/login") {
        navigate(from, { replace: true });
        return;
      }

      switch (role?.toLowerCase()) {
        case "admin":
          navigate("/admin", { replace: true });
          break;
        case "vendor":
          navigate("/vendor", { replace: true });
          break;
        case "user":
        default:
          navigate("/products", { replace: true });
          break;
      }
    },
    [location.state, navigate],
  );

  useEffect(() => {
    if (user && !isLoading) {
      redirectBasedOnRole(user.role);
    }
  }, [user, isLoading, redirectBasedOnRole]);

  const handleChange = (field: "email" | "password", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (localError) setLocalError(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail || !formData.password) {
      setLocalError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    setLocalError(null);

    try {
      const role = await login({
        email: trimmedEmail,
        password: formData.password,
      });
      redirectBasedOnRole(role);
    } catch (err: any) {
      setLocalError(
        err?.message || "Invalid email or password. Please try again.",
      );
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-zinc-50 dark:bg-[#050505] flex flex-col justify-between px-4 py-6 md:py-8 text-zinc-900 dark:text-white transition-colors">
      {/* Top Header */}
      <header className="w-full max-w-md mb-4 mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-gray-400 hover:text-zinc-900 dark:hover:text-white bg-white dark:bg-white/3 hover:bg-zinc-100 dark:hover:bg-white/8 border border-zinc-200 dark:border-white/10 px-3.5 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
        >
          <ArrowLeft size={14} /> Back Home
        </button>
      </header>

      {/* Main Form Container */}
      <section className="w-full max-w-md bg-white dark:bg-[#0a0a0a] p-6 md:p-8 flex flex-col gap-6 shadow-2xl rounded-3xl border border-zinc-200 dark:border-white/10 my-auto mx-auto transition-colors">
        <section className="flex flex-col items-center text-center gap-2.5 pb-1">
          <IngeniLogo />
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
            Welcome Back
          </h1>
          <p className="text-xs text-zinc-500 dark:text-gray-400 max-w-xs">
            Sign in to access your Ingeni storefront, orders, and marketplace
            activity.
          </p>
        </section>

        <form onSubmit={handleLogin} className="flex flex-col gap-4" noValidate>
          <section className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1"
            >
              Email Address
            </label>
            <Input
              label=""
              type="email"
              placeholder="name@example.com"
              value={formData.email}
              onChange={(val: string) => handleChange("email", val)}
            />
          </section>

          <section className="space-y-1.5">
            <section className="flex justify-between items-center ml-1">
              <label
                htmlFor="login-password"
                className="text-zinc-700 dark:text-gray-200 font-medium text-xs"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
              >
                Forgot password?
              </Link>
            </section>
            <section className="relative flex items-center">
              <section className="w-full [&_input]:pr-10">
                <Input
                  label=""
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(val: string) => handleChange("password", val)}
                />
              </section>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 inset-y-0 my-auto h-8 w-8 flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors focus:outline-none cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </section>
          </section>

          {localError && (
            <section
              role="alert"
              className="bg-red-500/10 border border-red-500/20 p-3.5 rounded-xl"
            >
              <p className="text-red-600 dark:text-red-400 text-xs text-center font-medium">
                {localError}
              </p>
            </section>
          )}

          <section className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full relative flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold rounded-xl shadow-md transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-[#0a0a0a]"
            >
              {loading ? (
                <section className="flex items-center justify-center gap-2.5">
                  <svg
                    className="animate-spin h-4 w-4 text-white shrink-0"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  <span>Signing in...</span>
                </section>
              ) : (
                "Sign In"
              )}
            </button>
          </section>
        </form>

        <footer className="text-center pt-3 border-t border-zinc-100 dark:border-white/5">
          <p className="text-zinc-500 dark:text-gray-400 md:text-xs text-[11px]">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="text-blue-600 dark:text-blue-400 font-semibold hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
            >
              Create an account
            </Link>
          </p>
        </footer>
      </section>

      {/* Spacer for vertical alignment */}
      <section className="max-w-md w-full mx-auto hidden md:block" />
    </section>
  );
};

export default Login;