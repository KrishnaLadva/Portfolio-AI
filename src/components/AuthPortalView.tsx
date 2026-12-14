import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

export type AuthMode = 'login' | 'signup' | 'forgot-password';

interface AuthPortalViewProps {
  mode: AuthMode;
  redirectNotice?: string | null;
  onChangeMode: (mode: AuthMode) => void;
  onSuccessRedirect: () => void;
  onBackToShowcase: () => void;
}

export default function AuthPortalView({
  mode,
  redirectNotice = null,
  onChangeMode,
  onSuccessRedirect,
  onBackToShowcase,
}: AuthPortalViewProps) {
  const {
    user,
    authLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
  } = useFirebase();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    setStatusMessage(null);
    clearAuthError();
  }, [mode, clearAuthError]);

  useEffect(() => {
    if (user) {
      onSuccessRedirect();
    }
  }, [user, onSuccessRedirect]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot-password') {
      const sent = await sendPasswordReset(trimmedEmail);
      if (sent) {
        setStatusMessage(
          `Password reset link sent to ${trimmedEmail}. Check your inbox and spam folder.`,
        );
      }
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'signup') {
      if (displayName.trim().length < 2) {
        setFormError('Please enter your name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Passwords do not match. Please re-enter them.');
        return;
      }
      const created = await signUpWithEmail({
        displayName: displayName.trim(),
        email: trimmedEmail,
        password,
      });
      if (created) {
        setStatusMessage(
          'Account created! Verification email sent. Opening your PortfolioAI Studio...',
        );
        onSuccessRedirect();
      }
      return;
    }

    const signedIn = await signInWithEmail({ email: trimmedEmail, password });
    if (signedIn) {
      onSuccessRedirect();
    }
  }

  async function handleGoogleContinue() {
    setFormError(null);
    setStatusMessage(null);
    clearAuthError();
    const googleUser = await signInWithGoogle();
    if (googleUser) {
      onSuccessRedirect();
    }
  }

  const activeError = formError || authError;

  return (
    <section
      aria-labelledby="auth-portal-heading"
      className="paper-dots-bg min-h-[calc(100vh-140px)] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToShowcase}
          className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Krishna&apos;s Showcase</span>
        </button>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Editorial Left Column */}
          <div className="lg:col-span-5">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              portfolioai studio
            </p>
            <h1
              id="auth-portal-heading"
              className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl"
            >
              {mode === 'signup'
                ? 'Create Your Own Creative Portfolio'
                : mode === 'forgot-password'
                  ? 'Reset Your Password'
                  : 'Welcome Back to PortfolioAI'}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#524656] sm:text-base">
              Build your own scrapbook-editorial portfolio with projects, skills, education,
              experience, and private/public visibility controls—isolated securely under your own
              account.
            </p>

            <div className="paper-card-soft mt-6 bg-[#fff19e] p-5 -rotate-1">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#7e2853]" aria-hidden="true" />
                <div className="text-xs leading-relaxed text-[#29212b]">
                  <p className="font-semibold">Multi-User Privacy Guarantee</p>
                  <p className="mt-1 text-[#524656]">
                    New accounts start with a clean, empty private portfolio. Your profile,
                    projects, and credentials stay private until you choose to publish.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Auth Card Right Column */}
          <div className="lg:col-span-7">
            <div className="paper-card relative bg-white p-6 sm:p-8">
              <span
                aria-hidden="true"
                className="washi-strip pointer-events-none absolute -top-3 right-10 h-6 w-24 rotate-2 rounded-xs"
              />

              {/* Mode Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="flex flex-wrap gap-2 border-b border-[#29212b]/15 pb-4"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => onChangeMode('login')}
                  className={`rounded-md border border-[#29212b] px-4 py-2 text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                      : 'bg-[#fffaf0] text-[#524656] hover:bg-[#f6b7cb]/40'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => onChangeMode('signup')}
                  className={`rounded-md border border-[#29212b] px-4 py-2 text-xs font-semibold transition-colors ${
                    mode === 'signup'
                      ? 'bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                      : 'bg-[#fffaf0] text-[#524656] hover:bg-[#f6b7cb]/40'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'forgot-password'}
                  onClick={() => onChangeMode('forgot-password')}
                  className={`rounded-md border border-[#29212b] px-4 py-2 text-xs font-semibold transition-colors ${
                    mode === 'forgot-password'
                      ? 'bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                      : 'bg-[#fffaf0] text-[#524656] hover:bg-[#f6b7cb]/40'
                  }`}
                >
                  Forgot Password
                </button>
              </div>

              {redirectNotice && !statusMessage && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[#29212b] bg-[#ded5ff]/60 px-4 py-3 text-xs font-semibold text-[#29212b]"
                >
                  {redirectNotice}
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#29212b] bg-[#fff19e] px-4 py-3 text-xs font-semibold text-[#29212b]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7e2853]" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {activeError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#29212b] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]"
                >
                  {activeError}
                </div>
              )}

              {/* Continue with Google */}
              {mode !== 'forgot-password' && (
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => void handleGoogleContinue()}
                    className="paper-btn-secondary flex w-full items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                    <span>Continue with Google</span>
                  </button>

                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-[#29212b]/15" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524656]">
                      or with email
                    </span>
                    <div className="h-px flex-1 bg-[#29212b]/15" />
                  </div>
                </div>
              )}

              <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>

                {mode !== 'forgot-password' && (
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#29212b]"
                      >
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => onChangeMode('forgot-password')}
                          className="text-xs font-semibold text-[#7e2853] hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                )}

                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="paper-btn-primary mt-2 flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  {authLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : mode === 'signup' ? (
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  ) : mode === 'forgot-password' ? (
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {mode === 'signup'
                      ? 'Create PortfolioAI Account'
                      : mode === 'forgot-password'
                        ? 'Send Reset Link'
                        : 'Sign In to Dashboard'}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
