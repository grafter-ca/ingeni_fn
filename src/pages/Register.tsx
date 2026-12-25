// src/pages/Register.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { EastAfricanPhoneInput } from "../components/ui/EastAfricanPhoneInput";
import CountrySelect from "../components/ui/CountrySelect";
import { useAuthActions, useAuthState } from "../context/AuthContext";
import {
  ArrowLeft,
  MailCheck,
  Eye,
  EyeOff,
  Link as LinkIcon,
  Check,
  Circle,
  ShieldAlert,
} from "lucide-react";

interface RegisterPayloadProps {
  name: string;
  email: string;
  password: string;
  phone: string;
  country: string;
  image?: string;
}

const IngeniLogo: React.FC = () => (
  <Link
    to="/"
    className="inline-flex flex-col items-center gap-2.5 select-none group"
  >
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
  </Link>
);

const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuthActions();
  const { user, isLoading } = useAuthState();

  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    country: "RW",
    phone: "",
    image: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirect already authenticated users
  useEffect(() => {
    if (user && !isLoading) {
      const role = user.role?.toLowerCase();
      if (role === "admin") navigate("/admin", { replace: true });
      else if (role === "vendor") navigate("/vendor", { replace: true });
      else navigate("/products", { replace: true });
    }
  }, [user, isLoading, navigate]);

  // Live password rule checks
  const passwordChecks = useMemo(() => {
    const pw = formData.password;
    return {
      minLength: pw.length >= 8,
      hasUpperAndLower: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
      hasNumberOrSymbol: /[\d\W]/.test(pw),
      matchesConfirm: pw.length > 0 && pw === formData.confirmPassword,
    };
  }, [formData.password, formData.confirmPassword]);

  const isPasswordStepValid =
    passwordChecks.minLength &&
    passwordChecks.hasUpperAndLower &&
    passwordChecks.hasNumberOrSymbol &&
    passwordChecks.matchesConfirm;

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (localError) setLocalError(null);
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (
        !formData.name.trim() ||
        !formData.email.trim() ||
        !formData.password ||
        !formData.confirmPassword
      ) {
        setLocalError("Please fill in all required account fields.");
        return;
      }
      if (!formData.email.includes("@")) {
        setLocalError("Please enter a valid email address.");
        return;
      }
      if (!passwordChecks.minLength) {
        setLocalError("Password must be at least 8 characters long.");
        return;
      }
      if (!passwordChecks.hasUpperAndLower) {
        setLocalError(
          "Password must include both uppercase and lowercase letters.",
        );
        return;
      }
      if (!passwordChecks.hasNumberOrSymbol) {
        setLocalError(
          "Password must include at least one number or special character.",
        );
        return;
      }
      if (!passwordChecks.matchesConfirm) {
        setLocalError("Passwords do not match. Please verify and try again.");
        return;
      }
      setLocalError(null);
      setStep(2);
    } else {
      await handleSubmitFinal();
    }
  };

  const handleSubmitFinal = async () => {
    if (!formData.phone || formData.phone.trim().length < 9) {
      setLocalError("Please enter a valid phone number for your region.");
      return;
    }

    setLoading(true);
    setLocalError(null);

    try {
      const payload: RegisterPayloadProps = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        phone: formData.phone.trim(),
        country: formData.country,
      };

      if (formData.image && formData.image.trim() !== "") {
        payload.image = formData.image.trim();
      }

      await register(payload);
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Registration error details:", err);
      const serverMessage =
        err?.data?.message ||
        err?.response?.data?.message ||
        err?.message ||
        err?.link ||
        "Registration failed. Email might already be in use.";

      const formattedMessage = Array.isArray(serverMessage)
        ? serverMessage.join(", ")
        : String(serverMessage);

      // If the backend rejects the password (e.g., compromised/weak) or email, return user to Step 1
      const lowerMsg = formattedMessage.toLowerCase();
      if (
        lowerMsg.includes("password") ||
        lowerMsg.includes("compromised") ||
        lowerMsg.includes("email") ||
        lowerMsg.includes("user already exists")
      ) {
        setStep(1);
      }

      setLocalError(formattedMessage);
    } finally {
      setLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <section className="min-h-screen bg-zinc-50 dark:bg-[#050505] flex flex-col justify-between px-4 sm:px-6 py-6 md:py-8 text-zinc-900 dark:text-white transition-colors overflow-y-auto">
        <header className="w-full max-w-md mx-auto">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-gray-400 hover:text-zinc-900 dark:hover:text-white bg-white dark:bg-white/3 hover:bg-zinc-100 dark:hover:bg-white/8 border border-zinc-200 dark:border-white/10 px-3.5 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft size={14} /> Back Home
          </button>
        </header>

        <section className="w-full max-w-md bg-white dark:bg-[#0a0a0a] p-6 sm:p-8 flex flex-col items-center text-center gap-6 shadow-2xl rounded-3xl border border-zinc-200 dark:border-white/10 my-auto mx-auto transition-colors">
          <IngeniLogo />
          <section className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <MailCheck size={32} />
          </section>
          <section className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Check your email
            </h1>
            <p className="text-sm text-zinc-500 dark:text-gray-400">
              We&apos;ve sent a secure verification link to{" "}
              <span className="text-zinc-900 dark:text-white font-medium break-all">
                {formData.email}
              </span>
              . Please verify your inbox to activate your Ingeni Market account.
            </p>
          </section>

          <section className="w-full pt-4 border-t border-zinc-100 dark:border-white/10">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium h-11 rounded-xl transition-colors text-sm cursor-pointer shadow-lg shadow-blue-600/25"
            >
              Proceed to Sign In
            </button>
          </section>
        </section>
        <section className="max-w-md w-full mx-auto hidden md:block" />
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-zinc-50 dark:bg-[#050505] flex flex-col justify-between px-4 sm:px-6 py-6 md:py-8 text-zinc-900 dark:text-white transition-colors overflow-y-auto">
      <header className="w-full max-w-md mx-auto mb-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-gray-400 hover:text-zinc-900 dark:hover:text-white bg-white dark:bg-white/3 hover:bg-zinc-100 dark:hover:bg-white/8 border border-zinc-200 dark:border-white/10 px-3.5 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
        >
          <ArrowLeft size={14} /> Back Home
        </button>
      </header>

      <section className="w-full max-w-md bg-white dark:bg-[#0a0a0a] p-6 sm:p-8 flex flex-col gap-6 shadow-2xl rounded-3xl border border-zinc-200 dark:border-white/10 my-auto mx-auto transition-colors">
        <section className="flex flex-col items-center text-center gap-2.5 border-b border-zinc-100 dark:border-white/10 pb-4">
          <IngeniLogo />
          <h1 className="text-2xl capitalize font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
            Create Your Ingeni account
          </h1>
          <p className="text-xs text-zinc-500 dark:text-gray-400 uppercase tracking-widest font-mono">
            Step {step} of 2:{" "}
            {step === 1 ? "Account Credentials" : "Personal Details"}
          </p>

          {/* 2-Step Progress Bar */}
          <section className="w-full max-w-48 grid grid-cols-2 gap-1.5 pt-1">
            <section className="h-1.5 rounded-full bg-blue-600 transition-colors" />
            <section
              className={`h-1.5 rounded-full transition-colors ${
                step === 2 ? "bg-blue-600" : "bg-zinc-200 dark:bg-white/10"
              }`}
            />
          </section>
        </section>

        <form onSubmit={handleNextStep} className="flex flex-col gap-4" noValidate>
          {step === 1 ? (
            <>
              <section className="space-y-1.5">
                <label className="block text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
                  Full Name
                </label>
                <Input
                  label=""
                  type="text"
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(val: string) => handleChange("name", val)}
                />
              </section>

              <section className="space-y-1.5">
                <label className="block text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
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
                <label className="block text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
                  Password
                </label>
                <section className="relative flex items-center">
                  <section className="w-full [&_input]:pr-10">
                    <Input
                      label=""
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a strong, unique password"
                      value={formData.password}
                      onChange={(val: string) => handleChange("password", val)}
                    />
                  </section>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 inset-y-0 my-auto h-8 w-8 flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors focus:outline-none cursor-pointer"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </section>
              </section>

              <section className="space-y-1.5">
                <label className="block text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
                  Confirm Password
                </label>
                <section className="relative flex items-center">
                  <section className="w-full [&_input]:pr-10">
                    <Input
                      label=""
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter password"
                      value={formData.confirmPassword}
                      onChange={(val: string) =>
                        handleChange("confirmPassword", val)
                      }
                    />
                  </section>
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 inset-y-0 my-auto h-8 w-8 flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors focus:outline-none cursor-pointer"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </section>
              </section>

              {/* Live Password Requirements Checklist */}
              <section className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-white/3 border border-zinc-200 dark:border-white/10 space-y-2">
                <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  Password requirements:
                </p>
                <ul className="space-y-1.5 text-[11px]">
                  <li
                    className={`flex items-center gap-2 transition-colors ${
                      passwordChecks.minLength
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {passwordChecks.minLength ? (
                      <Check size={13} className="shrink-0" />
                    ) : (
                      <Circle size={13} className="shrink-0 opacity-60" />
                    )}
                    <span>At least 8 characters long</span>
                  </li>
                  <li
                    className={`flex items-center gap-2 transition-colors ${
                      passwordChecks.hasUpperAndLower
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {passwordChecks.hasUpperAndLower ? (
                      <Check size={13} className="shrink-0" />
                    ) : (
                      <Circle size={13} className="shrink-0 opacity-60" />
                    )}
                    <span>Uppercase and lowercase letters (A–Z, a–z)</span>
                  </li>
                  <li
                    className={`flex items-center gap-2 transition-colors ${
                      passwordChecks.hasNumberOrSymbol
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {passwordChecks.hasNumberOrSymbol ? (
                      <Check size={13} className="shrink-0" />
                    ) : (
                      <Circle size={13} className="shrink-0 opacity-60" />
                    )}
                    <span>At least one number or special symbol</span>
                  </li>
                  <li
                    className={`flex items-center gap-2 transition-colors ${
                      passwordChecks.matchesConfirm
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {passwordChecks.matchesConfirm ? (
                      <Check size={13} className="shrink-0" />
                    ) : (
                      <Circle size={13} className="shrink-0 opacity-60" />
                    )}
                    <span>Passwords match</span>
                  </li>
                  <li className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 pt-0.5">
                    <ShieldAlert size={13} className="shrink-0 text-blue-500" />
                    <span>Must be unique (not a leaked/common password)</span>
                  </li>
                </ul>
              </section>

              <section
                className={`pt-1 ${
                  !isPasswordStepValid ? "opacity-80" : ""
                }`}
              >
                <Button label="Continue" type="submit" />
              </section>
            </>
          ) : (
            <>
              {/* Avatar URI Input Section */}
              <section className="flex flex-col gap-1.5">
                <section className="flex flex-wrap justify-between items-center ml-1 gap-1">
                  <label className="text-zinc-700 dark:text-gray-200 font-medium text-xs">
                    Profile Avatar URI (Optional)
                  </label>
                  <span className="text-[10px] text-zinc-400">
                    e.g. Cloudinary / Unsplash URL
                  </span>
                </section>

                <section className="relative flex items-center">
                  <section className="absolute left-3.5 text-zinc-400 pointer-events-none">
                    <LinkIcon size={16} />
                  </section>
                  <input
                    type="url"
                    placeholder="https://res.cloudinary.com/.../avatar.png"
                    value={formData.image}
                    onChange={(e) => handleChange("image", e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-white/3 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </section>

                <section className="flex items-center justify-between px-1">
                  <span className="text-[10px] text-zinc-400">
                    Need a quick test placeholder?
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleChange(
                        "image",
                        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
                      )
                    }
                    className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer font-medium"
                  >
                    Use Sample URL
                  </button>
                </section>

                {formData.image && (
                  <section className="flex items-center gap-3 p-2.5 bg-zinc-50 dark:bg-white/2 border border-zinc-200 dark:border-white/10 rounded-xl mt-1">
                    <section className="w-9 h-9 rounded-full overflow-hidden bg-zinc-200 dark:bg-white/10 flex items-center justify-center shrink-0 border border-zinc-300 dark:border-white/10">
                      <img
                        src={formData.image}
                        alt="Avatar preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    </section>
                    <span className="text-[11px] text-zinc-500 truncate flex-1">
                      {formData.image}
                    </span>
                  </section>
                )}
              </section>

              <section className="flex flex-col gap-1.5">
                <label className="text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
                  Phone Number
                </label>
                <EastAfricanPhoneInput
                  value={formData.phone}
                  onChange={(phone: string) => handleChange("phone", phone)}
                />
              </section>

              <section className="flex flex-col gap-1.5">
                <label className="text-zinc-700 dark:text-gray-200 font-medium text-xs ml-1">
                  Country / Region
                </label>
                <CountrySelect
                  value={formData.country}
                  onChange={(country: string) =>
                    handleChange("country", country)
                  }
                />
              </section>

              <section className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full sm:w-1/3 bg-zinc-100 dark:bg-white/5 text-zinc-700 dark:text-gray-300 rounded-xl font-medium hover:bg-zinc-200 dark:hover:bg-white/15 transition-colors border border-zinc-200 dark:border-white/10 h-11 text-sm flex items-center justify-center cursor-pointer"
                >
                  Back
                </button>
                <section className="w-full sm:w-2/3">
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
                        <span>Registering...</span>
                      </section>
                    ) : (
                      "Complete Signup"
                    )}
                  </button>
                </section>
              </section>
            </>
          )}

          {localError && (
            <section
              role="alert"
              className="bg-red-500/10 border border-red-500/20 p-3.5 rounded-xl mt-1"
            >
              <p className="text-red-600 dark:text-red-400 text-xs text-center font-medium">
                {localError}
              </p>
            </section>
          )}
        </form>

        <footer className="text-center pt-3 border-t border-zinc-100 dark:border-white/5">
          <p className="text-zinc-500 dark:text-gray-400 text-xs">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-600 dark:text-blue-400 font-semibold hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
            >
              Sign In
            </Link>
          </p>
        </footer>
      </section>
      <section className="max-w-md w-full mx-auto hidden md:block" />
    </section>
  );
};

export default Register;