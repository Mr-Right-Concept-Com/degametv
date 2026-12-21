import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from "@/lib/routing/router-compat";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, TicketCheck, AlertCircle } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function isClaimedResponse(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return record.claimed === true;
}

export default function LiveGuestClaim() {
  usePageTitle('Claim Event Ticket');
  const [params] = useSearchParams();
  const queryToken = params.get('token') || '';
  const [claimToken] = useState(() =>
    queryToken || (typeof window !== 'undefined' ? window.localStorage.getItem('degame_live_guest_claim_token') || window.sessionStorage.getItem('degame_live_guest_claim_token') : '') || ''
  );
  const { user, loading: authLoading, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // The one-time claim secret must not remain in browser history or referrer URLs.
  useEffect(() => {
    if (!claimToken) return;
    if (queryToken) {
      // The verified-email link may open a new tab; localStorage preserves this one-time claim across tabs.
      window.localStorage.setItem('degame_live_guest_claim_token', claimToken);
      window.sessionStorage.setItem('degame_live_guest_claim_token', claimToken);
    }
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('token');
    window.history.replaceState(window.history.state, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  }, [claimToken, queryToken]);

  const requestVerifiedSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (emailBusy) return;
    const email = claimEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage('Enter the same email address used when purchasing this ticket.');
      return;
    }
    setEmailBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: window.location.origin + '/live/claim',
        },
      });
      if (error) throw error;
      setEmailSent(true);
      setMessage('A secure sign-in link has been sent. Open it in this browser to verify your purchase email and finish claiming the ticket.');
    } catch {
      setMessage('A sign-in link could not be sent. Check the email address and authentication email configuration, then retry.');
    } finally {
      setEmailBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    const claim = async () => {
      if (authLoading) return;
      if (!claimToken || !/^[a-f0-9]{64}$/i.test(claimToken)) {
        window.localStorage.removeItem('degame_live_guest_claim_token');
        window.sessionStorage.removeItem('degame_live_guest_claim_token');
        setMessage('This ticket claim link is invalid.');
        return;
      }
      if (!user) {
        setMessage('Sign in or create an account using the same email address that received this ticket.');
        return;
      }

      setBusy(true);
      try {
        const tokenHash = await sha256(claimToken);
        if (!active) return;
        const { data, error } = await supabase.rpc('claim_live_guest_ticket', { p_token_hash: tokenHash });
        if (!active) return;
        if (error || !isClaimedResponse(data)) {
          setMessage('This ticket could not be claimed. Sign in with the purchase email and try again, or contact support.');
          return;
        }
        window.localStorage.removeItem('degame_live_guest_claim_token');
        window.sessionStorage.removeItem('degame_live_guest_claim_token');
        setDone(true);
        setMessage('Your ticket is now attached to your account.');
      } catch (cause: unknown) {
        if (!active) return;
        const detail = cause instanceof Error ? cause.message : '';
        setMessage(detail.includes('crypto') || detail.includes('digest')
          ? 'Secure ticket verification is unavailable in this browser. Open this link in a secure browser and try again.'
          : 'This ticket could not be claimed. Please try again or contact support.');
      } finally {
        if (active) setBusy(false);
      }
    };
    void claim();
    return () => { active = false; };
  }, [claimToken, user?.id, authLoading]);

  return <MainLayout>
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-10">
      <Card className="w-full"><CardContent className="space-y-4 p-8 text-center">
        {busy ? <Loader2 className="mx-auto h-9 w-9 animate-spin" /> : done ? <TicketCheck className="mx-auto h-10 w-10 text-green-600" /> : <AlertCircle className="mx-auto h-10 w-10 text-primary" />}
        <h1 className="text-xl font-bold">{done ? 'Ticket claimed' : 'Claim your event ticket'}</h1>
        <p role="status" className="text-sm text-muted-foreground">{message}</p>
        {!user && !authLoading && !done && <form onSubmit={requestVerifiedSignIn} className="space-y-3 text-left">
          <div className="space-y-1"><Label htmlFor="claim-email">Purchase email address</Label><Input id="claim-email" type="email" autoComplete="email" required value={claimEmail} onChange={(event) => { setClaimEmail(event.target.value); setEmailSent(false); }} placeholder="you@example.com" /></div>
          <Button type="submit" className="w-full" disabled={emailBusy || emailSent}>{emailBusy ? 'Sending secure link…' : emailSent ? 'Sign-in link sent' : 'Email me a secure sign-in link'}</Button>
          <p className="text-xs text-muted-foreground">Use the same email address that received the ticket. If you do not have an account, DeGame will create one after email verification.</p>
        </form>}
        {user && !done && <Button type="button" variant="outline" className="w-full" onClick={() => void signOut()}>Switch to the purchase email account</Button>}
        {!user && !authLoading && !done && <Button asChild variant="ghost" className="w-full"><Link to={'/auth?next=' + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash)}>Use password sign-in instead</Link></Button>}
        {done && <Button asChild className="w-full"><Link to="/dashboard?tab=tickets">Open My Tickets</Link></Button>}
        <Button variant="outline" asChild className="w-full"><Link to="/">Return home</Link></Button>
      </CardContent></Card>
    </div>
  </MainLayout>;
}
