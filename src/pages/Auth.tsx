import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from "@/lib/routing/router-compat";
import { Play, Mail, Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useBranding } from '@/components/branding/BrandingProvider';
import { buildAuthCallbackUrl, parseAuthEmailOtpCallback } from '@/lib/auth-redirect';

const emailSchema = z.string().email('Please enter a valid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const fullNameSchema = z.string().trim().min(2, 'Enter your full name').max(100, 'Name must be 100 characters or fewer');

function safeInternalReturnTo(value: string | null | undefined, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0) return fallback;
  const containsControlCharacter = typeof value === 'string' && [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || containsControlCharacter) return fallback;
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.origin !== window.location.origin || parsed.pathname === "/auth" || parsed.pathname === "/reset-password") return fallback;
    return parsed.pathname + parsed.search + parsed.hash;
  } catch { return fallback; }
}

export default function Auth() {
  usePageTitle('Sign In');
  const { platformName } = useBranding();
  const [isLogin, setIsLogin] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [callbackMessage, setCallbackMessage] = useState("");
  const [callbackNeedsResend, setCallbackNeedsResend] = useState(false);
  const [pendingOtpCallback, setPendingOtpCallback] = useState<ReturnType<typeof parseAuthEmailOtpCallback>>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const isMounted = useRef(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string; confirmPassword?: string; terms?: string }>({});
  
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
  const requestedNext = new URLSearchParams(location.search).get('next');
  const candidateReturnTo = requestedNext ?? (fromState?.pathname ? fromState.pathname + (fromState.search ?? '') + (fromState.hash ?? '') : (isLogin ? '/' : '/start'));
  const returnTo = safeInternalReturnTo(candidateReturnTo, isLogin ? "/" : "/start");

  useEffect(() => {
    isMounted.current = true;
    setIsHydrated(true);
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get("error_description") ?? params.get("error");
    if (callbackError) {
      setCallbackMessage(/expired|invalid|already used|otp_expired/i.test(callbackError)
        ? "This verification link has expired or has already been used. Request a fresh email below."
        : "Email verification could not be completed. Request a fresh verification email.");
      setCallbackNeedsResend(true);
    } else if (parseAuthEmailOtpCallback(window.location.search)) {
      const callback = parseAuthEmailOtpCallback(window.location.search);
      if (callback) {
        setPendingOtpCallback(callback);
        setCallbackMessage("Your secure email link is ready. Continue below to verify it.");
        setCallbackNeedsResend(callback.type === "signup");
      }
    } else if (params.has("code") || window.location.hash.includes("access_token")) {
      void supabase.auth.getSession().then(({ data, error }) => {
        if (!isMounted.current) return;
        if (error || !data.session) {
          setCallbackMessage("The verification link could not establish a session. It may have expired or already been used.");
          setCallbackNeedsResend(true);
        } else {
          void supabase.auth.refreshSession().then(({ error: refreshError }) => {
            if (isMounted.current) setCallbackMessage(refreshError
              ? "The link was accepted, but session refresh failed. Sign in again to continue."
              : "Your email link was accepted and your session is ready.");
          });
        }
      });
    }
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    if (user && isMounted.current) navigate(returnTo, { replace: true });
  }, [user, navigate, returnTo]);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string; fullName?: string; confirmPassword?: string; terms?: string } = {};
    
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }
    
    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }

    if (!isLogin) {
      const nameResult = fullNameSchema.safeParse(fullName);
      if (!nameResult.success) newErrors.fullName = nameResult.error.errors[0].message;
      if (confirmPassword !== password) newErrors.confirmPassword = 'Passwords do not match';
      if (!acceptedTerms) newErrors.terms = 'Please accept the Terms of Service and Privacy Policy';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email.trim().toLowerCase(), password);
        if (!isMounted.current) return;
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('Invalid email or password');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Welcome back!');
          navigate(returnTo, { replace: true });
        }
      } else {
        const { error } = await signUp(email.trim().toLowerCase(), password, fullName.trim(), buildAuthCallbackUrl("/auth", returnTo, import.meta.env.VITE_AUTH_CALLBACK_ORIGIN, window.location.origin));
        if (!isMounted.current) return;
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('This email is already registered');
          } else {
            toast.error(error.message);
          }
        } else {
          setConfirmationPending(true);
          toast.success('Account created. Check your email to verify your address.');
        }
      }
    } catch (err: unknown) {
      if (!isMounted.current) return;
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      toast.error(message);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex" data-auth-hydrated={isHydrated ? "true" : "false"}>
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Play className="w-7 h-7 text-white fill-white" />
            </div>
            <span className="text-2xl font-display font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {platformName}
            </span>
          </div>

          {callbackMessage && <section role="status" className="mb-5 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <p className="text-sm">{callbackMessage}</p>
            {pendingOtpCallback && <Button type="button" className="mt-3 w-full" disabled={resetLoading} onClick={async () => {
              setResetLoading(true);
              try {
                const { data, error } = await supabase.auth.verifyOtp(pendingOtpCallback);
                if (error || !data.session) throw error ?? new Error("Verification did not establish a session.");
                setPendingOtpCallback(null);
                setCallbackNeedsResend(false);
                setCallbackMessage("Your email address has been verified. Continuing…");
                navigate(returnTo, { replace: true });
              } catch {
                setCallbackMessage("This verification link is invalid, expired or already used. Request a fresh email.");
                setCallbackNeedsResend(pendingOtpCallback.type === "signup" || pendingOtpCallback.type === "invite");
                setPendingOtpCallback(null);
              } finally { if (isMounted.current) setResetLoading(false); }
            }}>{resetLoading ? "Verifying…" : "Continue and verify email"}</Button>}
            {callbackNeedsResend && <Button type="button" variant="outline" className="mt-3 w-full" disabled={resetLoading} onClick={async () => {
              const normalized = email.trim().toLowerCase();
              if (!emailSchema.safeParse(normalized).success) { setCallbackMessage("Enter your account email above, then request a fresh verification link."); return; }
              setResetLoading(true);
              try {
                const { error } = await supabase.auth.resend({ type: "signup", email: normalized, options: { emailRedirectTo: buildAuthCallbackUrl("/auth", returnTo, import.meta.env.VITE_AUTH_CALLBACK_ORIGIN, window.location.origin) } });
                if (error) throw error;
                setCallbackMessage("A fresh verification email has been sent. Previously issued links may no longer work.");
                setCallbackNeedsResend(false);
              } catch (error) { setCallbackMessage(error instanceof Error ? error.message : "Could not resend verification email. Try again."); }
              finally { if (isMounted.current) setResetLoading(false); }
            }}>{resetLoading ? "Sending…" : "Resend verification email"}</Button>}
            <Button type="button" variant="ghost" size="sm" className="mt-1 w-full" onClick={async () => {
              const { error } = await supabase.auth.refreshSession();
              if (error) { await supabase.auth.signOut(); setCallbackMessage("Session recovery failed. You have been signed out safely; sign in again."); }
              else setCallbackMessage("Session refreshed.");
            }}>Retry session recovery</Button>
          </section>}
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold mb-2">
              {isLogin ? 'Welcome back' : 'Create account'}
            </h1>
            <p className="text-muted-foreground">
              {isLogin
                ? 'Enter your credentials to access your account'
                : 'Start your streaming journey today'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={`pl-10 ${errors.fullName ? 'border-destructive' : ''}`}
                  />
                </div>
                {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className={`pl-10 ${errors.email ? 'border-destructive' : ''}`}
                />
              </div>
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  className={`pl-10 pr-10 ${errors.password ? 'border-destructive' : ''}`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input id="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setErrors((prev) => ({ ...prev, confirmPassword: undefined })); }}
                    className={errors.confirmPassword ? 'border-destructive' : ''} required />
                  {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
                </div>
                <div className="space-y-1">
                  <label className="flex items-start gap-2 text-sm text-muted-foreground">
                    <input type="checkbox" checked={acceptedTerms} onChange={(e) => { setAcceptedTerms(e.target.checked); setErrors((prev) => ({ ...prev, terms: undefined })); }} className="mt-1 accent-[hsl(var(--primary))]" required />
                    <span>I agree to the <a className="text-primary underline" href="/terms" target="_blank" rel="noreferrer">Terms of Service</a> and <a className="text-primary underline" href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
                  </label>
                  {errors.terms && <p className="text-sm text-destructive">{errors.terms}</p>}
                </div>
              </>
            )}

          {isLogin && (
              <div className="text-right">
                <Button
                  type="button"
                  variant="link"
                  className="text-primary p-0 h-auto"
                  disabled={resetLoading}
                  onClick={async () => {
                    if (resetLoading) return;
                    const normalizedEmail = email.trim().toLowerCase();
                    if (!normalizedEmail) {
                      toast.error('Please enter your email first');
                      return;
                    }
                    const emailResult = emailSchema.safeParse(normalizedEmail);
                    if (!emailResult.success) {
                      toast.error('Please enter a valid email address');
                      return;
                    }
                    setResetLoading(true);
                    try {
                      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
                        redirectTo: buildAuthCallbackUrl("/reset-password", returnTo, import.meta.env.VITE_AUTH_CALLBACK_ORIGIN, window.location.origin),
                      });
                      if (error) throw error;
                      if (isMounted.current) toast.success('Password reset link sent! Check your email.');
                    } catch (err: unknown) {
                      if (!isMounted.current) return;
                      const message = err instanceof Error ? err.message : 'Failed to send reset email';
                      toast.error(message || 'Failed to send reset email');
                    } finally {
                      if (isMounted.current) setResetLoading(false);
                    }
                  }}
                >
                  {resetLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {resetLoading ? 'Sending reset link…' : 'Forgot password?'}
                </Button>
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:opacity-90"
              disabled={loading || (!isLogin && !acceptedTerms)}
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isLogin ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </Button>
          </form>

          {confirmationPending && !isLogin && (
            <section className="mt-5 rounded-xl border border-primary/30 bg-primary/5 p-4" role="status">
              <h2 className="font-semibold">Verify your email to finish creating your account</h2>
              <p className="mt-1 text-sm text-muted-foreground">We sent a confirmation link to {email.trim().toLowerCase()}. Open it on this device to activate your account. You can return here to sign in if the link opens elsewhere.</p>
              <Button type="button" variant="outline" className="mt-3 w-full" disabled={resetLoading} onClick={async () => {
                setResetLoading(true);
                try {
                  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: buildAuthCallbackUrl("/auth", returnTo, import.meta.env.VITE_AUTH_CALLBACK_ORIGIN, window.location.origin) } });
                  if (error) throw error;
                  toast.success('A new verification email has been sent.');
                } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Could not resend verification email.'); }
                finally { if (isMounted.current) setResetLoading(false); }
              }}>{resetLoading ? 'Sending…' : 'Resend verification email'}</Button>
            </section>
          )}
          <p className="mt-5 text-center text-xs text-muted-foreground">Email verification helps protect account access. You can explore DeGame as a viewer first and apply for Creator or Studio access separately.</p>
          {/* Toggle */}
          <p className="text-center mt-6 text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              disabled={!isHydrated}
              onClick={() => {
                setIsLogin(!isLogin);
                setErrors({});
                setConfirmationPending(false);
                setConfirmPassword('');
                setAcceptedTerms(false);
              }}
              className="text-primary hover:underline font-medium"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:flex flex-1 relative bg-card">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-background" />
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center">
            <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-gradient-primary flex items-center justify-center animate-float">
              <Play className="w-16 h-16 text-white fill-white" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-4">
              Stream Without Limits
            </h2>
            <p className="text-muted-foreground max-w-md">
              Access thousands of movies, series, live events, and exclusive cinema experiences.
              Your entertainment, your way.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
