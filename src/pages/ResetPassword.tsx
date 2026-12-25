import { useState, useEffect, useRef } from 'react';
import { useNavigate } from "@/lib/routing/router-compat";
import { Lock, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';
import { parseAuthEmailOtpCallback } from '@/lib/auth-redirect';

export default function ResetPassword() {
  usePageTitle('Reset Password');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [recoveryVerified, setRecoveryVerified] = useState(false);
  const [pendingRecovery, setPendingRecovery] = useState<ReturnType<typeof parseAuthEmailOtpCallback>>(null);
  const navigate = useNavigate();
  const requestedNext = new URLSearchParams(window.location.search).get('next');
  const returnTo = (() => {
    if (!requestedNext || !requestedNext.startsWith("/") || requestedNext.startsWith("//") || requestedNext.includes("\\")) return "/";
    try {
      const target = new URL(requestedNext, window.location.origin);
      if (target.origin !== window.location.origin || target.pathname === '/auth' || target.pathname === '/reset-password') return '/';
      return target.pathname + target.search + target.hash;
    } catch { return '/'; }
  })();
  const isMounted = useRef(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMounted.current = true;
    const hash = window.location.hash;
    const callback = parseAuthEmailOtpCallback(window.location.search);
    if (callback?.type === "recovery") {
      setPendingRecovery(callback);
    } else if (hash.includes('type=recovery')) {
      setRecoveryVerified(true);
    } else {
      toast.error('Invalid or expired reset link');
      navigate('/auth', { replace: true });
    }
    return () => {
      isMounted.current = false;
      if (redirectTimer.current !== null) clearTimeout(redirectTimer.current);
    };
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      if (!isMounted.current) return;
      setSuccess(true);
      toast.success('Password updated successfully!');
      redirectTimer.current = setTimeout(() => {
        if (isMounted.current) navigate(returnTo, { replace: true });
      }, 2000);
    } catch (err: unknown) {
      if (!isMounted.current) return;
      const message = err instanceof Error ? err.message : 'Failed to update password';
      toast.error(message || 'Failed to update password');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center space-y-4">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
          <h1 className="text-2xl font-bold">Password Updated!</h1>
          <p className="text-muted-foreground">Redirecting you now…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Reset Password</h1>
          <p className="text-muted-foreground mt-2">Enter your new password below</p>
        </div>

        {pendingRecovery && !recoveryVerified && <section className="space-y-3 rounded-xl border p-4" role="status">
          <p className="text-sm text-muted-foreground">Confirm this secure password-reset link before choosing a new password.</p>
          <Button type="button" className="w-full" disabled={loading} onClick={async () => {
            setLoading(true);
            try {
              const { data, error } = await supabase.auth.verifyOtp(pendingRecovery);
              if (error || !data.session) throw error ?? new Error("Recovery verification did not establish a session.");
              setPendingRecovery(null);
              setRecoveryVerified(true);
              window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
            } catch {
              toast.error("This reset link is invalid, expired or already used. Request a new password reset email.");
              navigate('/auth', { replace: true });
            } finally { if (isMounted.current) setLoading(false); }
          }}>{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Continue to reset password"}</Button>
        </section>}
        {recoveryVerified && <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                minLength={6}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10"
                minLength={6}
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Password'}
          </Button>
        </form>}
      </div>
    </div>
  );
}
