import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Youtube,
} from "lucide-react";
import { mapFirebaseAuthError, useAuth } from "../context/AuthContext";
import type { AuthView } from "../types";

interface AuthGatewayProps {
  authView: AuthView;
  onChangeAuthView: (view: AuthView) => void;
}

const SHOWCASE_FEATURES = [
  {
    title: "Opportunity Finder & Internships",
    detail: "Official portals (NCS, AICTE) & 18 engineering tracks",
    icon: BriefcaseBusiness,
    iconBg: "bg-sky-500/20 text-sky-300 border-sky-400/30",
  },
  {
    title: "AI Skill Gap & 30-Day Roadmap",
    detail: "Personalized 4 hrs/day plan synced to your branch",
    icon: Target,
    iconBg: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30",
  },
  {
    title: "Telugu & English Video Classes",
    detail: "Curated tech channels, practice tests & progress tracking",
    icon: Youtube,
    iconBg: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30",
  },
  {
    title: "Course PDF Library & AI Solver",
    detail: "Branch notes, lab manuals, projects & Gemini mentor chats",
    icon: FileText,
    iconBg: "bg-amber-500/20 text-amber-300 border-amber-400/30",
  },
];

export const AuthGateway: React.FC<AuthGatewayProps> = ({ authView, onChangeAuthView }) => {
  const { registerWithEmail, signInWithEmail, signInWithGoogle, sendPasswordReset } = useAuth();

  // Sign In state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register / Sign Up state (never persisted in storage or logs)
  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot Password state
  const [resetEmail, setResetEmail] = useState("");
  const [resetSuccessMessage, setResetSuccessMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [needsEmailSetup, setNeedsEmailSetup] = useState(false);

  const switchView = (next: AuthView) => {
    setErrorMessage("");
    setNeedsEmailSetup(false);
    setResetSuccessMessage("");
    onChangeAuthView(next);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setNeedsEmailSetup(false);

    if (!loginEmail.trim() || !loginPassword) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail({ email: loginEmail, password: loginPassword });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setNeedsEmailSetup(mapped.requiresEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setNeedsEmailSetup(false);

    if (fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!regEmail.trim() || !regEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please verify your confirmation password.");
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        fullName: fullName.trim(),
        email: regEmail,
        password: regPassword,
      });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setNeedsEmailSetup(mapped.requiresEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setResetSuccessMessage("");
    setNeedsEmailSetup(false);

    if (!resetEmail.trim() || !resetEmail.includes("@")) {
      setErrorMessage("Please enter the email address associated with your account.");
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(resetEmail);
      setResetSuccessMessage(
        `If an account exists for ${resetEmail.trim()}, a password reset link has been sent to that inbox.`
      );
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setNeedsEmailSetup(mapped.requiresEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage("");
    setNeedsEmailSetup(false);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setNeedsEmailSetup(mapped.requiresEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const isRegisterView = authView === "signup" || authView === "register";
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/45 to-slate-100 flex flex-col justify-between">
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xl shadow-blue-950/5">
          {/* Colorful Navy Showcase Panel */}
          <div className="lg:col-span-6 bg-gradient-to-br from-[#071426] via-[#0B1B34] to-[#13346B] text-white p-7 sm:p-10 flex flex-col justify-between gap-7 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
            />

            <div className="relative space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shrink-0">
                    <Compass className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-display text-lg font-bold tracking-tight text-white">
                      CareerCompass AI
                    </p>
                    <p className="text-xs text-blue-200/80">
                      Professional Student Career Edition
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-blue-100">
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>Gemini Powered</span>
                </span>
              </div>

              <div className="space-y-2 pt-1">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                  {isRegisterView
                    ? "Build your career-ready engineering workspace"
                    : authView === "forgot-password"
                    ? "Recover access to your student workspace"
                    : "Welcome back to CareerCompass AI"}
                </h1>
                <p className="text-sm text-blue-100/85 leading-relaxed">
                  One organized workspace for engineering opportunities, internships, AI skill-gap
                  reports, 4-hour daily roadmaps, bilingual video classes, and Course PDFs.
                </p>
              </div>

              {/* Colorful Feature Cards Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {SHOWCASE_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="rounded-2xl border border-white/12 bg-white/[0.07] p-3.5 space-y-2"
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${feat.iconBg}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-white leading-snug">
                          {feat.title}
                        </p>
                        <p className="text-[11px] text-blue-100/75 mt-0.5 leading-relaxed">
                          {feat.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative space-y-4 border-t border-white/15 pt-5">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/70">
                  Trusted Career &amp; Learning Ecosystems
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                    Google
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                    Microsoft
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                    TCS
                  </span>
                  <span className="rounded-lg border border-sky-400/25 bg-sky-500/15 px-2.5 py-1 text-sky-200">
                    AICTE Internships
                  </span>
                  <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                    NCS India
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-blue-100/80">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>
                    Secured with Firebase Authentication and strict per-student Firestore isolation.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Light-Mode Auth Form Column */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center bg-white">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Student Access
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-950 mt-1">
                {isRegisterView
                  ? "Create your free account"
                  : authView === "forgot-password"
                  ? "Reset your password"
                  : "Sign in to continue"}
              </h2>
            </div>

            {/* Switcher tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-4 mb-6">
              <button
                type="button"
                onClick={() => switchView("signin")}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  authView === "signin"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchView("register")}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isRegisterView
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                Register / Sign Up
              </button>
              {authView === "forgot-password" && (
                <span className="rounded-xl bg-blue-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-blue-700 border border-blue-200">
                  Forgot Password
                </span>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm text-red-900 space-y-1.5"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
                {needsEmailSetup && (
                  <p className="pl-6 text-xs text-red-800">
                    Admin setup: Firebase Console → Authentication → Sign-in method → Enable
                    Email/Password.
                  </p>
                )}
              </div>
            )}

            {resetSuccessMessage && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm text-emerald-900 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{resetSuccessMessage}</span>
              </div>
            )}

            {/* SIGN IN FORM */}
            {authView === "signin" && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="signin-password" className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(loginEmail);
                        switchView("forgot-password");
                      }}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signin-password"
                      type={showLoginPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Sign in</span>
                </button>
              </form>
            )}

            {/* REGISTER / SIGN UP FORM */}
            {isRegisterView && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label htmlFor="reg-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-fullname"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={100}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Ananya Sharma"
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-password"
                        type={showRegPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className={inputClasses}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Create Student Account</span>
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {authView === "forgot-password" && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Enter your registered email address and Firebase Authentication will send you a
                  secure password reset link.
                </p>
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Registered Email
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    <span>Send Reset Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView("signin")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </form>
            )}

            {/* Google Sign-In option (provisioned out-of-the-box) */}
            {authView !== "forgot-password" && (
              <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
                <div className="text-center text-xs text-slate-500">Or continue with</div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50/50 hover:border-blue-300 shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 sm:px-8 py-4 text-xs text-slate-500 text-center">
        CareerCompass AI · Protected Student Workspace · Firebase Authentication &amp; Cloud Firestore
      </footer>
    </div>
  );
};

interface ProtectedRouteProps {
  children: React.ReactNode;
  authView: AuthView;
  onChangeAuthView: (view: AuthView) => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  authView,
  onChangeAuthView,
}) => {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        <p className="text-sm font-medium">Verifying your student session...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGateway authView={authView} onChangeAuthView={onChangeAuthView} />;
  }

  return <>{children}</>;
};
