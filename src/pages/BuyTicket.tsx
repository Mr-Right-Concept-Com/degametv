import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from "@/lib/routing/router-compat";
import { useAuth } from '@/hooks/useAuth';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { MapPin, Mail, Zap, Check, ArrowLeft, Loader2, Clock, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useRuntimeConfig } from '@/contexts/RuntimeConfigContext';
import { fetchCatalogRows } from '@/integrations/supabase/catalog';

const emailSchema = z.string().trim().email('Please enter a valid email');
const freeClaimSchema = z.object({ claimed: z.boolean(), stream_id: z.string().uuid(), already_claimed: z.boolean().optional() });
const paymentMethodsSchema = z.object({ methods: z.array(z.object({ id: z.string(), name: z.string(), mode: z.string(), available: z.boolean(), supportedCurrencies: z.array(z.string()), supportedRegions: z.array(z.string()).default([]) })) });
const seatInventorySchema = z.array(z.object({ id:z.string().uuid(), screening_id:z.string().uuid(), section:z.string(), row_label:z.string().nullable().optional(), seat_label:z.string(), price_tier:z.string().nullable().optional(), is_enabled:z.boolean(), availability_status:z.enum(['available','reserved']), is_available:z.boolean() }));
const seatReservationSchema = z.object({ success:z.literal(true), reservation_id:z.string().uuid(), status:z.literal('held'), hold_expires_at:z.string().datetime() });
const releaseSeatSchema = z.object({ success:z.literal(true), reservation_id:z.string().uuid(), status:z.literal('released') });
type SeatHoldState = { reservationId:string; seatId:string; orderId:string; expiresAt:string; checkoutUrl:string };

interface Screening {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster_url: string;
  banner_url: string;
  screening_date: string;
  duration: number;
  location_pricing: { nigeria?: number; international?: number; base?: number; currency?: string };
  base_price?: number | null;
  base_currency?: string | null;
  replay_base_price?: number | null;
  status: string;
  event_type?: string;
  access_model?: 'FREE' | 'TICKETED';
  live_price_ngn?: number | null;
  live_price_usd?: number | null;
  lifecycle?: string;
  replay_price_ngn?: number | null;
  replay_price_usd?: number | null;
  replay_access_model?: 'INCLUDED_WITH_TICKET' | 'SEPARATE_PRICE' | 'FREE_REPLAY';
  refund_policy?: string | null;
}
const locationPricingSchema=z.object({
  nigeria:z.number().optional(),international:z.number().optional(),base:z.number().optional(),currency:z.string().optional(),
}).passthrough();
const publicScreeningSchema=z.object({
  id:z.string().uuid(),title:z.string(),slug:z.string(),
  description:z.string().nullable().optional(),poster_url:z.string().nullable().optional(),
  banner_url:z.string().nullable().optional(),screening_date:z.string().nullable().optional(),
  duration:z.number().nullable().optional(),location_pricing:z.unknown(),status:z.string(),
  base_price:z.number().nullable().optional(),base_currency:z.string().nullable().optional(),
  replay_base_price:z.number().nullable().optional(),event_type:z.string().nullable().optional(),
  access_model:z.enum(['FREE','TICKETED']).nullable().optional(),lifecycle:z.string().nullable().optional(),
  live_price_ngn:z.number().nullable().optional(),live_price_usd:z.number().nullable().optional(),
  replay_price_ngn:z.number().nullable().optional(),replay_price_usd:z.number().nullable().optional(),
  replay_access_model:z.enum(['INCLUDED_WITH_TICKET','SEPARATE_PRICE','FREE_REPLAY']).nullable().optional(),
  refund_policy:z.string().nullable().optional(),
}).passthrough();
export default function BuyTicket() {
  const { slug } = useParams<{ slug: string }>();
  const [step, setStep] = useState<'location' | 'email' | 'payment' | 'confirmation'>('location');
  const [location, setLocation] = useState<'nigeria' | 'international'>('international');
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [localCurrency, setLocalCurrency] = useState<string | null>(null);
  const [localConverted, setLocalConverted] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<Array<{id:string;name:string;mode:string;available:boolean;supportedCurrencies:string[];supportedRegions:string[]}>>([]);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);
  const [paymentMethodsLoadError, setPaymentMethodsLoadError] = useState(false);
  const [paymentMethodsReloadKey, setPaymentMethodsReloadKey] = useState(0);
  const [seatInventory, setSeatInventory] = useState<z.infer<typeof seatInventorySchema>>([]);
  const [seatInventoryLoading, setSeatInventoryLoading] = useState(false);
  const [seatInventoryError, setSeatInventoryError] = useState(false);
  const [seatInventoryReloadKey, setSeatInventoryReloadKey] = useState(0);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [seatHold, setSeatHold] = useState<SeatHoldState | null>(null);
  const [seatHoldNow, setSeatHoldNow] = useState(Date.now());
  const [seatHoldBusy, setSeatHoldBusy] = useState(false);
  const [seatHoldError, setSeatHoldError] = useState('');
  const [walletBalance, setWalletBalance] = useState<{currency:string;balanceMajor:number}|null>(null);
  const [walletBalanceLoading, setWalletBalanceLoading] = useState(false);
  const [walletBalanceLoadError, setWalletBalanceLoadError] = useState(false);
  const [walletBalanceReloadKey, setWalletBalanceReloadKey] = useState(0);
  const [processing, setProcessing] = useState(false);
  const paymentAttemptRef = useRef(false);
  const [paymentError, setPaymentError] = useState('');
  const [screening, setScreening] = useState<Screening | null>(null);
  const [loadingScreening, setLoadingScreening] = useState(true);
  const [screeningLoadError, setScreeningLoadError] = useState(false);
  const [screeningReloadKey, setScreeningReloadKey] = useState(0);
  const { user } = useAuth();
  const runtime = useRuntimeConfig();
  const [freeClaimBusy, setFreeClaimBusy] = useState(false);
  const [freeStreamId, setFreeStreamId] = useState<string | null>(null);
  const [livePaid, setLivePaid] = useState(false);
  usePageTitle(screening?.title ? `Buy Ticket — ${screening.title}` : 'Buy Ticket');
  const [confirmation, setConfirmation] = useState<{ticketCode:string;watchCode:string;expiresAt?:string;emailSent?:boolean;location?:'nigeria'|'international';price?:number;currency?:string}|null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoadingScreening(true);
    setScreeningLoadError(false);
    setScreening(null);
    const fetchScreening = async () => {
      try {
        if (!slug) return;
        const rows = await fetchCatalogRows(
          {
            view: 'public_screenings_catalog',
            select: 'id,content_id,title,slug,description,poster_url,banner_url,trailer_url,release_date,screening_date,duration,location_pricing,base_price,base_currency,replay_base_price,status,access_model,event_type,lifecycle,live_price_ngn,live_price_usd,live_recording_status,live_started_at,live_ended_at,live_replay_ready_at,replay_price_ngn,replay_price_usd,replay_access_hours,replay_access_model,refund_policy,cast_crew,gallery_images,age_rating,star_rating,review_count,allowed_countries,blocked_countries,cancelled_at,created_at,updated_at',
            filters: { slug: `eq.${slug}`, status: 'eq.published' },
            signal: controller.signal,
          },
          publicScreeningSchema,
        );
        if (!active) return;
        const row = rows[0];
        if (!row) return;
        let pricing: unknown = row.location_pricing;
        if (typeof pricing === 'string') {
          try { pricing = JSON.parse(pricing) as unknown; }
          catch { setScreeningLoadError(true); return; }
        }
        const parsedPricing = locationPricingSchema.safeParse(pricing);
        if (!parsedPricing.success) {
          setScreeningLoadError(true);
          return;
        }
        setScreening({
          id: row.id, title: row.title, slug: row.slug, description: row.description ?? '',
          poster_url: row.poster_url ?? '', banner_url: row.banner_url ?? '', screening_date: row.screening_date ?? '',
          duration: row.duration ?? 0, location_pricing: parsedPricing.data, status: row.status,
          base_price: row.base_price, base_currency: row.base_currency, replay_base_price: row.replay_base_price,
          event_type: row.event_type ?? undefined, access_model: row.access_model ?? undefined, lifecycle: row.lifecycle ?? undefined,
          live_price_ngn: row.live_price_ngn, live_price_usd: row.live_price_usd,
          replay_price_ngn: row.replay_price_ngn, replay_price_usd: row.replay_price_usd,
          replay_access_model: row.replay_access_model ?? undefined, refund_policy: row.refund_policy,
        });
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === 'AbortError')) {
          console.error('ticket_screening_catalog_load_failed', error);
          setScreeningLoadError(true);
        }
      } finally {
        if (active) setLoadingScreening(false);
      }
    };
    void fetchScreening();
    return () => { active = false; controller.abort(); };
  }, [slug, screeningReloadKey]);

  const retryScreeningLoad = () => {
    setScreening(null);
    setScreeningLoadError(false);
    setLoadingScreening(true);
    setScreeningReloadKey(key => key + 1);
  };

  useEffect(() => {
    let active = true;
    setPaymentMethodsLoading(true);
    setPaymentMethodsLoadError(false);
    void (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('list-payment-methods', { method: 'GET' });
        const parsed = paymentMethodsSchema.safeParse(data as unknown);
        if (!active) return;
        if (error || !parsed.success) {
          setPaymentMethods([]);
          setPaymentMethodsLoadError(true);
          return;
        }
        setPaymentMethods(parsed.data.methods.map(method => ({
          id: method.id,
          name: method.name,
          mode: method.mode,
          available: method.available,
          supportedCurrencies: method.supportedCurrencies,
          supportedRegions: method.supportedRegions,
        })));
      } catch (error) {
        if (!active) return;
        console.error('ticket_payment_methods_load_failed', error);
        setPaymentMethods([]);
        setPaymentMethodsLoadError(true);
      } finally {
        if (active) setPaymentMethodsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [paymentMethodsReloadKey]);

  // Runtime seat selection depends on applying migration 20261220020000_seat_hold_read_and_release.sql.
  useEffect(() => {
    if (!screening || screening.event_type !== 'live' || screening.lifecycle === 'replay') { setSeatInventory([]); setSelectedSeatId(null); return; }
    let active = true;
    setSeatInventoryLoading(true); setSeatInventoryError(false);
    void (async () => {
      try {
        const { data, error } = await supabase.from('public_screening_seats' as never).select('*').eq('screening_id' as never, screening.id).order('seat_label' as never);
        const parsed = seatInventorySchema.safeParse(data as unknown);
        if (!active) return;
        if (error || !parsed.success) { setSeatInventory([]); setSeatInventoryError(true); return; }
        setSeatInventory(parsed.data);
        setSelectedSeatId(current => current && parsed.data.some(seat => seat.id === current && seat.is_available) ? current : null);
      } catch { if (active) { setSeatInventory([]); setSeatInventoryError(true); } }
      finally { if (active) setSeatInventoryLoading(false); }
    })();
    return () => { active = false; };
  }, [screening?.id, screening?.event_type, screening?.lifecycle, seatInventoryReloadKey]);

  useEffect(() => {
    if (!seatHold) return;
    const timer = window.setInterval(() => setSeatHoldNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [seatHold?.reservationId]);

  useEffect(() => {
    if (!user) {
      setWalletBalance(null);
      setWalletBalanceLoading(false);
      setWalletBalanceLoadError(false);
      return;
    }
    let active = true;
    setWalletBalanceLoading(true);
    setWalletBalanceLoadError(false);
    void (async () => {
      try {
        const { data, error } = await supabase.rpc('get_my_personal_wallet_balances');
        const schema = z.array(z.object({
          currency: z.string(),
          balance_major: z.union([z.number(), z.string()]),
        }));
        const parsed = schema.safeParse(data as unknown);
        if (!active) return;
        if (error || !parsed.success) {
          setWalletBalance(null);
          setWalletBalanceLoadError(true);
          return;
        }
        const expectedCurrency = (localCurrency || screening?.base_currency || (location === 'nigeria' ? 'NGN' : 'USD')).toUpperCase();
        const match = parsed.data.find(row => row.currency.toUpperCase() === expectedCurrency);
        setWalletBalance(match ? { currency: match.currency, balanceMajor: Number(match.balance_major) } : { currency: expectedCurrency, balanceMajor: 0 });
      } catch (error) {
        if (!active) return;
        console.error('ticket_wallet_balance_load_failed', error);
        setWalletBalance(null);
        setWalletBalanceLoadError(true);
      } finally {
        if (active) setWalletBalanceLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id, localCurrency, screening?.base_currency, location, walletBalanceReloadKey]);

  useEffect(() => {
    const config = runtime.config;
    if (!config) return;
    const detectedCountry = config.geo.countryCode;
    setCountryCode(sessionStorage.getItem('degame_checkout_country') || detectedCountry);
    setLocalCurrency(sessionStorage.getItem('degame_checkout_currency') || config.currency);
    if (!sessionStorage.getItem('degame_checkout_location') && detectedCountry) {
      setLocation(detectedCountry === 'NG' ? 'nigeria' : 'international');
    }
  }, [runtime.config]);

  useEffect(() => {
    if (!screening || !localCurrency) return;
    const isNigeria = location === 'nigeria';
    const hasBasePrice = screening.base_price !== null && screening.base_price !== undefined;
    const isReplayPrice = screening.lifecycle === 'replay';
    const replay = isReplayPrice ? (hasBasePrice ? screening.replay_base_price : (isNigeria ? screening.replay_price_ngn : screening.replay_price_usd)) : null;
    const amount = replay != null ? Number(replay) : hasBasePrice ? Number(screening.base_price) : Number(screening.location_pricing?.[location] ?? 0);
    const fromCurrency = hasBasePrice ? String(screening.base_currency || '').toUpperCase() : (isNigeria ? 'NGN' : 'USD');
    if (!Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(fromCurrency)) {
      setLocalConverted(null);
      return;
    }
    if (localCurrency === fromCurrency) {
      setLocalConverted(amount);
      return;
    }
    let active = true;
    void supabase.functions.invoke('convert-currency', {
      body: { amount, fromCurrency, toCurrency: localCurrency, country: countryCode ?? undefined },
    }).then(({ data, error }) => {
      if (active) setLocalConverted(!error && Number.isFinite(data?.converted) ? Number(data.converted) : null);
    });
    return () => { active = false; };
  }, [screening, location, localCurrency, countryCode]);

  useEffect(() => {
    if (!screening) return;
    const reference = new URLSearchParams(window.location.search).get('reference');
    const savedEmail = sessionStorage.getItem('degame_checkout_email') || '';
    const savedLocation = sessionStorage.getItem('degame_checkout_location') === 'international' ? 'international' : 'nigeria';
    const savedCountry = sessionStorage.getItem('degame_checkout_country');
    const savedCurrency = sessionStorage.getItem('degame_checkout_currency');
    if (savedCountry) setCountryCode(savedCountry);
    if (savedCurrency) setLocalCurrency(savedCurrency);
    if (!reference) return;
    setLocation(savedLocation);
    setStep('payment');
    let active = true;
    setEmail(savedEmail);
    setProcessing(true);
    const poll = async () => {
      for (let i = 0; i < 6 && active; i += 1) {
        const result = await supabase.functions.invoke('payment-status', { body: { reference } });
        if (!active) return;
        if (!result.error && result.data?.status === 'paid' && reference.startsWith('DTVL_')) {
          setLivePaid(true);
          setStep('confirmation');
          sessionStorage.removeItem('degame_checkout_email');
          sessionStorage.removeItem('degame_checkout_location');
          sessionStorage.removeItem('degame_checkout_country');
          sessionStorage.removeItem('degame_checkout_currency');
          sessionStorage.removeItem('degame_checkout_country');
          sessionStorage.removeItem('degame_checkout_currency');
          window.history.replaceState({}, '', window.location.pathname);
          toast.success('Payment confirmed. Your event ticket is ready in My Tickets or via the secure email claim link.');
          setProcessing(false);
          return;
        }
        if (!result.error && result.data?.status === 'paid' && result.data.watchCode && result.data.ticketCode) {
          setEmail(result.data.email || savedEmail);
          if (result.data.location === 'nigeria' || result.data.location === 'international') setLocation(result.data.location);
          setConfirmation(result.data);
          setStep('confirmation');
          sessionStorage.removeItem('degame_checkout_email');
          sessionStorage.removeItem('degame_checkout_location');
          window.history.replaceState({}, '', window.location.pathname);
          if (result.data.emailSent) toast.success('Payment confirmed. Your ticket is ready and the email has been sent.');
          else toast.message('Payment confirmed. Your ticket is ready below; email delivery is not configured yet.');
          setProcessing(false);
          return;
        }
        if (!result.error && result.data?.status === 'failed') {
          setPaymentError('Payment was not completed. You can retry checkout.');
          sessionStorage.removeItem('degame_checkout_email');
          setProcessing(false);
          return;
        }
        await new Promise(resolve => window.setTimeout(resolve, 2000));
      }
      if (active) { setPaymentError('Payment is still awaiting provider confirmation. Retry shortly; no ticket is issued until verification completes.'); setProcessing(false); }
    };
    void poll();
    return () => { active = false; };
  }, [screening]);

  if (loadingScreening) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (screeningLoadError) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="max-w-md text-center" role="alert">
            <h1 className="mb-2 text-xl font-bold">Checkout details are temporarily unavailable.</h1>
            <p className="mb-5 text-sm text-muted-foreground">We could not load and validate this event's ticket information. No payment has been started.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={retryScreeningLoad} className="rounded-full">Try again</Button>
              <Button asChild variant="outline" className="rounded-full"><Link to="/cinema">Browse Cinema</Link></Button>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!screening) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="text-center">
            <h1 className="text-xl font-bold mb-2">Screening Not Found</h1>
            <p className="text-muted-foreground mb-4 text-sm">This screening may have ended or doesn't exist.</p>
            <Button asChild className="rounded-full"><Link to="/cinema">Browse Screenings</Link></Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const pricing = screening.location_pricing;
  const isReplay = screening.lifecycle === 'replay';
  const hasBasePrice = screening.base_price !== null && screening.base_price !== undefined;
  const replayPrice = hasBasePrice ? screening.replay_base_price : (location === 'nigeria' ? screening.replay_price_ngn : screening.replay_price_usd);
  const basePrice = isReplay && replayPrice != null ? Number(replayPrice) : hasBasePrice ? Number(screening.base_price) : Number(pricing[location] ?? 0);
  const currency = hasBasePrice ? String(screening.base_currency || runtime.config?.baseCurrency || 'USD') : (location === 'nigeria' ? 'NGN' : 'USD');
  const symbol = currency;
  const total = basePrice;
  const walletCurrency = (localCurrency ?? currency).toUpperCase();
  const walletBalanceMatches = walletBalance?.currency === walletCurrency;
  const walletCanPay = Boolean(user?.email && walletBalanceMatches && walletBalance && walletBalance.balanceMajor >= (localConverted ?? total));
  const eligiblePaymentMethods = paymentMethods.filter(method => method.available && method.supportedCurrencies.includes((localCurrency ?? currency).toUpperCase()) && (method.supportedRegions.length === 0 || (countryCode !== null && method.supportedRegions.includes(countryCode.toUpperCase()))));
  const seatHoldRemainingSeconds = seatHold ? Math.max(0, Math.ceil((Date.parse(seatHold.expiresAt) - seatHoldNow) / 1000)) : null;
  const seatHoldExpired = seatHoldRemainingSeconds !== null && seatHoldRemainingSeconds <= 0;
  const localPriceLabel = localConverted !== null && localCurrency ? new Intl.NumberFormat(undefined,{style:'currency',currency:localCurrency,maximumFractionDigits:2}).format(localConverted) : null;

  const steps = ['location', 'email', 'payment', 'confirmation'] as const;
  const currentIdx = steps.indexOf(step);

  const handleFreeClaim = async () => {
    if (!screening) return;
    if (!user) {
      toast.error('Sign in to claim your free event pass.');
      return;
    }
    setFreeClaimBusy(true);
    try {
      const { data, error } = await supabase.rpc(isReplay ? 'claim_free_replay_ticket' : 'claim_free_live_ticket', { p_screening_id: screening.id });
      const parsedClaim = freeClaimSchema.safeParse(data as unknown);
      if (error || !parsedClaim.success || !parsedClaim.data.claimed) {
        toast.error(error?.message || 'Free admission could not be claimed.');
        return;
      }
      setFreeStreamId(parsedClaim.data.stream_id);
      toast.success(parsedClaim.data.already_claimed ? 'Your free pass is already active.' : 'Your free event pass is ready.');
    } catch {
      toast.error('Free admission could not be claimed. Please retry.');
    } finally {
      setFreeClaimBusy(false);
    }
  };

  const reserveSeatHold = async (orderId: string, seatId: string, checkoutUrl: string): Promise<boolean> => {
    if (!screening || !user) { setSeatHoldError('Sign in is required to reserve a seat.'); return false; }
    // The release RPC and safe inventory view require migration 20261220020000_seat_hold_read_and_release.sql.
    const { data, error } = await supabase.rpc('reserve_screening_seat', { p_screening_id:screening.id, p_seat_id:seatId, p_screening_ticket_id:null, p_ticket_id:null, p_guest_payment_order_id:null, p_live_payment_order_id:orderId, p_hold_minutes:10 });
    const parsed = seatReservationSchema.safeParse(data as unknown);
    if (error || !parsed.success || !parsed.data.hold_expires_at) {
      setSeatHoldError(error?.message.includes('seat_already_reserved') || error?.message.includes('seat_unavailable') ? 'That seat is no longer available. Choose another seat and retry.' : error?.message.includes('valid_pending_order_required') ? 'The pending order is no longer eligible for a seat hold. Restart checkout.' : 'A seat hold could not be confirmed. No checkout was opened.');
      setSeatInventoryReloadKey(key => key + 1); return false;
    }
    setSeatHold({ reservationId:parsed.data.reservation_id, seatId, orderId, expiresAt:parsed.data.hold_expires_at, checkoutUrl });
    setSeatHoldNow(Date.now()); setSeatHoldError(''); return true;
  };

  const handleReleaseAndRetrySeatHold = async () => {
    if (!seatHold || !user || seatHoldBusy) return;
    setSeatHoldBusy(true); setSeatHoldError('');
    try {
      const { data, error } = await supabase.rpc('release_screening_seat_hold' as never, { p_reservation_id:seatHold.reservationId } as never);
      const released = releaseSeatSchema.safeParse(data as unknown);
      if (error || !released.success) {
        setSeatHoldError(error?.message.includes('reservation_not_owned_or_releasable') ? 'This hold can no longer be released by this account. Refresh seat availability.' : 'Seat release is unavailable. Apply migration 20261220020000_seat_hold_read_and_release.sql before retrying.');
        return;
      }
      const previousHold = seatHold; setSeatHold(null); setSeatInventoryReloadKey(key => key + 1);
      if (await reserveSeatHold(previousHold.orderId, previousHold.seatId, previousHold.checkoutUrl)) toast.success('Your seat hold has been renewed. Continue to secure checkout before it expires.');
    } catch { setSeatHoldError('Seat recovery could not be completed. Payment has not been confirmed.'); }
    finally { setSeatHoldBusy(false); }
  };

  const handlePayment = async () => {
    if (!selectedPayment || paymentAttemptRef.current) return;
    if (selectedSeatId && (!user || selectedPayment === 'personal_wallet')) { setPaymentError('Seat holds require a signed-in account and a pending external checkout order. Clear the seat selection or choose an eligible external method.'); return; }
    setPaymentError('');
    const walletCheckout = selectedPayment === 'personal_wallet';
    const emailCheck = emailSchema.safeParse(walletCheckout ? (user?.email ?? email) : email);
    if (!emailCheck.success) {
      toast.error(emailCheck.error.errors[0].message);
      setStep('email');
      return;
    }
    paymentAttemptRef.current = true;
    setProcessing(true);
    try {
      if (screening.event_type === 'live') {
        const { data, error } = await supabase.functions.invoke('process-live-payment', {
          body: { screeningId: screening.id, ticketType: isReplay ? 'replay' : 'live', method: selectedPayment, currency: localCurrency ?? currency, countryCode: countryCode ?? undefined, email: emailCheck.data, cohortId: runtime.config?.cohortId },
        });
        if (error || !data?.success) {
          const message = data?.error || error?.message || 'Live event checkout could not be started. No charge was made.';
          setPaymentError(message); toast.error(message); return;
        }
        if (data.walletPaid === true) {
          setEmail(emailCheck.data);
          setLivePaid(true);
          setStep('confirmation');
          toast.success('Personal Wallet payment confirmed. Your live event ticket is ready in My Tickets.');
          void supabase.rpc('get_my_personal_wallet_balances').then(({ data: balances }) => {
            const parsedBalances = z.array(z.object({ currency: z.string(), balance_major: z.union([z.number(), z.string()]) })).safeParse(balances as unknown);
            const match = parsedBalances.success ? parsedBalances.data.find(row => row.currency === walletCurrency) : undefined;
            if (match) setWalletBalance({ currency: match.currency, balanceMajor: Number(match.balance_major) });
          });
          return;
        }
        if (typeof data.checkoutUrl !== 'string' || typeof data.reference !== 'string') {
          const message = 'Live event checkout did not return a valid provider checkout link.';
          setPaymentError(message); toast.error(message); return;
        }
        if (selectedSeatId) {
          if (typeof data.order_id !== 'string' || !z.string().uuid().safeParse(data.order_id).success || !user) {
            const message = 'The payment service did not return a valid pending order for seat reservation. No checkout was opened.';
            setPaymentError(message); toast.error(message); return;
          }
          if (!await reserveSeatHold(data.order_id, selectedSeatId, data.checkoutUrl)) {
            setPaymentError(current => current || 'The selected seat could not be held. No checkout was opened.');
            return;
          }
        }
        sessionStorage.setItem('degame_checkout_email', emailCheck.data);
        sessionStorage.setItem('degame_checkout_location', location);
        if (countryCode) sessionStorage.setItem('degame_checkout_country', countryCode);
        if (localCurrency) sessionStorage.setItem('degame_checkout_currency', localCurrency);
        if (!selectedSeatId) window.location.assign(data.checkoutUrl);
        return;
      }
      const { data, error } = await supabase.functions.invoke('process-payment', { body: { method: selectedPayment, email: emailCheck.data, screeningId: screening.id, location, countryCode: countryCode ?? undefined, currency: localCurrency ?? currency, cohortId: runtime.config?.cohortId } });
      if (error || !data?.success) {
        const message = data?.error || error?.message || 'Checkout could not be started. No charge was made.';
        setPaymentError(message); toast.error(message); return;
      }
      if (data.walletPaid === true) {
        setEmail(emailCheck.data);
        setConfirmation({
          ticketCode: String(data.ticketCode || ''),
          watchCode: String(data.watchCode || ''),
          emailSent: false,
          location,
          price: Number(data.amount),
          currency: String(data.currency || walletCurrency),
        });
        setStep('confirmation');
        toast.success('Personal Wallet payment confirmed. Your ticket is ready.');
        void supabase.rpc('get_my_personal_wallet_balances').then(({ data: balances }) => {
          const parsedBalances = z.array(z.object({ currency: z.string(), balance_major: z.union([z.number(), z.string()]) })).safeParse(balances as unknown);
          const match = parsedBalances.success ? parsedBalances.data.find(row => row.currency === walletCurrency) : undefined;
          if (match) setWalletBalance({ currency: match.currency, balanceMajor: Number(match.balance_major) });
        });
        return;
      }
      if (typeof data.authorizationUrl !== 'string') {
        const message = 'Checkout did not return a valid provider authorization link.';
        setPaymentError(message); toast.error(message); return;
      }
      sessionStorage.setItem('degame_checkout_email', emailCheck.data);
      sessionStorage.setItem('degame_checkout_location', location);
      if (countryCode) sessionStorage.setItem('degame_checkout_country', countryCode);
      if (localCurrency) sessionStorage.setItem('degame_checkout_currency', localCurrency);
      window.location.assign(data.authorizationUrl);
    } catch { setPaymentError('Could not reach payment service. No charge was made.'); }
    finally { paymentAttemptRef.current = false; setProcessing(false); }
  };

  return (
    <MainLayout>
      <div className="min-h-screen py-6 sm:py-8 px-4">
        <div className="max-w-lg mx-auto">
          {/* Back */}
          <Button variant="ghost" size="sm" className="mb-4 rounded-full text-xs" asChild>
            <Link to="/cinema"><ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back</Link>
          </Button>

          {/* Movie Header */}
          <div className="mb-6 text-center">
            {screening.poster_url && (
              <div className="w-28 h-40 sm:w-32 sm:h-44 mx-auto rounded-xl overflow-hidden mb-3 shadow-lg">
                <img src={screening.poster_url} alt={screening.title} className="w-full h-full object-cover" />
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold mb-1">{screening.title}</h1>
            <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
              {screening.screening_date && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(screening.screening_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              )}
              {screening.duration && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {screening.duration}min
                </span>
              )}
            </div>
          </div>

          {seatHold ? (
            <Card className="mb-5 border-primary/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Your seat is temporarily held</CardTitle>
                <CardDescription>{seatHoldExpired ? 'This hold has expired. Release it and retry for a fresh server-side hold.' : `Hold expires in ${Math.floor((seatHoldRemainingSeconds ?? 0) / 60).toString().padStart(2,'0')}:${((seatHoldRemainingSeconds ?? 0) % 60).toString().padStart(2,'0')}.`}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{seatHoldExpired ? 'Seat hold expired. No payment success or ticket has been inferred.' : 'The server confirmed this seat reservation. Complete provider checkout before the hold expires.'}</p>
                {seatHoldError && <p role="alert" className="text-sm text-destructive">{seatHoldError}</p>}
                <Button className="w-full" disabled={seatHoldExpired || seatHoldBusy} onClick={() => window.location.assign(seatHold.checkoutUrl)}>Continue to secure checkout</Button>
                <Button type="button" variant="outline" className="w-full" disabled={seatHoldBusy} onClick={() => void handleReleaseAndRetrySeatHold()}>{seatHoldBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Release &amp; Retry Seat Hold</Button>
              </CardContent>
            </Card>
          ) : null}

          {freeStreamId ? (
            <Card className="border-success/30">
              <CardContent className="p-6 text-center space-y-4">
                <Check className="mx-auto h-10 w-10 text-success" />
                <h2 className="text-xl font-bold">Your free pass is ready</h2>
                <p className="text-sm text-muted-foreground">Admission is attached to your account. No payment was collected.</p>
                <Button asChild className="w-full rounded-full"><Link to={`/live/watch/${freeStreamId}?mode=live`}>Open live event</Link></Button>
                <Button asChild variant="outline" className="w-full rounded-full"><Link to="/tickets">My Tickets</Link></Button>
              </CardContent>
            </Card>
          ) : null}

          {/* Progress */}
          <nav aria-label="Ticket checkout progress" className="mb-6 grid grid-cols-4 gap-2 px-1">
            {steps.map((s, i) => (
              <div key={s} aria-current={i === currentIdx ? "step" : undefined} className="flex min-w-0 flex-col gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  i < currentIdx ? 'bg-success text-success-foreground scale-90'
                    : i === currentIdx ? 'bg-primary text-primary-foreground scale-110 shadow-lg'
                    : 'bg-secondary text-muted-foreground'
                }`}>
                  {i < currentIdx ? '✓' : i + 1}
                </div>
                <span className={`truncate text-[10px] font-medium capitalize sm:text-xs ${i === currentIdx ? "text-foreground" : "text-muted-foreground"}`}>{s === "location" ? "Region" : s === "email" ? "Details" : s === "payment" ? "Payment" : "Pass"}</span>
                <div className={`h-1 w-full rounded-full transition-colors ${i < currentIdx ? "bg-success" : i === currentIdx ? "bg-primary" : "bg-secondary"}`} />
              </div>
            ))}
          </nav>

          {/* Step: Location */}
          {step === 'location' && !freeStreamId && isReplay && screening.replay_access_model === 'INCLUDED_WITH_TICKET' ? (
            <Card className="animate-fade-in border-primary/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Replay included with your live ticket</CardTitle>
                <CardDescription>If you purchased or claimed live admission, your replay entitlement is already attached to that ticket.</CardDescription>
              </CardHeader>
              <CardContent><Button asChild className="w-full rounded-full"><Link to="/tickets">Open My Tickets</Link></Button></CardContent>
            </Card>
          ) : step === 'location' && !freeStreamId && ((screening.event_type === 'live' && isReplay && screening.replay_access_model === 'FREE_REPLAY') || (screening.event_type === 'live' && !isReplay && screening.access_model === 'FREE')) ? (
            <Card className="animate-fade-in border-success/30">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base"><Check className="h-4 w-4 text-success"/> Free admission</CardTitle>
                <CardDescription>{isReplay ? 'This replay is free. Claim one replay pass on your account.' : 'This event is free. Claim one live pass on your account.'} No payment details are required.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {!user && <p className="text-sm text-muted-foreground">Sign in first to attach your pass to your account.</p>}
                <Button className="w-full rounded-full" disabled={!user || freeClaimBusy} onClick={handleFreeClaim}>
                  {freeClaimBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                  {freeClaimBusy ? 'Claiming pass…' : 'Claim free pass'}
                </Button>
              </CardContent>
            </Card>
          ) : step === 'location' && !freeStreamId && (
            <Card className="animate-fade-in border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="w-4 h-4 text-primary" />
                  Where are you watching from?
                </CardTitle>
                <CardDescription className="text-xs">Your location determines ticket price</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="checkout-country">Your country or territory</Label>
                  <select id="checkout-country" className="h-11 w-full rounded-xl border bg-background px-3 text-sm" value={countryCode ?? ''} onChange={event => {
                    const selected = runtime.config?.countries.find(country => country.country_code === event.target.value);
                    if (!selected) return;
                    setCountryCode(selected.country_code);
                    setLocalCurrency(selected.currency_code);
                    setLocation(selected.country_code === 'NG' ? 'nigeria' : 'international');
                    setSelectedPayment(null);
                  }}>
                    <option value="">Choose your country</option>
                    {(runtime.config?.countries ?? []).map(country => <option key={country.country_code} value={country.country_code}>{String(country.metadata?.country_name || country.country_code)} · {country.currency_code}</option>)}
                  </select>
                  <p className="text-xs text-muted-foreground">Detected country and currency are preselected where available. You can change them before checkout.</p>
                </div>
                <div className="rounded-xl bg-secondary/40 border border-border/50 p-4 space-y-1">
                  <p className="text-xs text-muted-foreground">Creator base price</p>
                  <p className="text-xl font-bold">{currency} {basePrice.toLocaleString()}</p>
                  {localPriceLabel && <p className="text-sm text-muted-foreground">Estimated local price: {localPriceLabel}</p>}
                  {!localPriceLabel && localCurrency && localCurrency !== currency && <p className="text-xs text-muted-foreground">Live FX estimate is unavailable. Checkout will not charge in a converted currency without a verified FX rate.</p>}
                </div>
                {screening.refund_policy && (
                  <div className="rounded-xl bg-secondary/40 border border-border/50 p-3 text-[11px] text-muted-foreground">
                    <p className="font-medium text-foreground mb-1 text-xs">Refund Policy</p>
                    {screening.refund_policy}
                  </div>
                )}
                <Button className="w-full rounded-full mt-4 h-11" onClick={() => setStep('email')} disabled={!countryCode}>
                  Continue
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Email */}
          {step === 'email' && (
            <Card className="animate-fade-in border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="w-4 h-4 text-primary" />
                  Where should we send your watch link?
                </CardTitle>
                <CardDescription className="text-xs">Instant "Watch Now" link after payment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-xs mb-1.5 block">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 rounded-xl"
                    autoComplete="email"
                    required
                    aria-invalid={email.length > 0 && !emailSchema.safeParse(email).success}
                    autoFocus
                  />
                  <p className="text-[10px] text-muted-foreground mt-1.5">We only use it to send your watch link.</p>
                  {email.length > 0 && !emailSchema.safeParse(email).success && (
                    <p role="alert" className="mt-1 text-xs text-destructive">Enter a valid email address to continue.</p>
                  )}
                </div>
                <div className="flex gap-2.5">
                  <Button variant="outline" className="flex-1 rounded-full h-10" onClick={() => setStep('location')}>Back</Button>
                  <Button className="flex-1 rounded-full h-10" onClick={() => setStep('payment')} disabled={!emailSchema.safeParse(email).success}>
                    Continue
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step: Payment */}
          {step === 'payment' && (
            <Card className="animate-fade-in border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Zap className="w-4 h-4 text-primary" />
                  Choose Payment Method
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentError && (
                  <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    {paymentError}
                  </div>
                )}
                <div className="bg-secondary/30 p-3 rounded-xl space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Ticket</span><span>{symbol}{basePrice.toLocaleString()}</span></div>
                  <Separator />
                  <div className="flex justify-between font-bold text-base"><span>Total</span><span className="text-primary">{symbol}{total.toLocaleString()}</span></div>
                   {localConverted !== null && localCurrency && <p className="text-right text-xs text-muted-foreground">Approx. {new Intl.NumberFormat(undefined, { style: "currency", currency: localCurrency }).format(localConverted)} · display estimate only; charged in {currency}</p>}
                   {countryCode && <p className="text-right text-[11px] text-muted-foreground">Detected region: {countryCode}. You can change the ticket pricing region above.</p>}
                  <p className="text-xs text-muted-foreground">Final amount is calculated and validated by the payment server.</p>
                </div>

                {/* Methods */}
                <div className="space-y-2" role="group" aria-label="Available payment methods">
                  {user && (
                    <button
                      type="button"
                      aria-pressed={selectedPayment === 'personal_wallet'}
                      disabled={!walletCanPay}
                      onClick={() => { setSelectedPayment('personal_wallet'); setSelectedSeatId(null); }}
                      className={`w-full p-3.5 border-2 rounded-xl transition-all flex items-center gap-3 ${selectedPayment === 'personal_wallet' ? 'border-primary bg-primary/5 shadow-sm' : 'border-border'} ${walletCanPay ? '' : 'opacity-60 cursor-not-allowed'}`}
                    >
                      <span className="text-xl">◈</span>
                      <span className="flex-1 text-left">
                        <span className="block text-sm font-medium">Personal Wallet</span>
                        <span className="block text-xs text-muted-foreground">
                          {walletBalanceMatches && walletBalance
                            ? `Balance: ${new Intl.NumberFormat(undefined, { style: 'currency', currency: walletCurrency }).format(walletBalance.balanceMajor)}`
                            : walletBalanceLoading
                              ? `Checking ${walletCurrency} wallet balance…`
                              : walletBalanceLoadError
                                ? 'Wallet balance unavailable'
                                : `No ${walletCurrency} wallet balance`}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">{walletCanPay ? 'Instant' : 'Insufficient balance'}</span>
                      {selectedPayment === 'personal_wallet' && <Check className="w-4 h-4 text-primary" />}
                    </button>
                  )}
                  {!user && <p className="rounded-md border border-border p-3 text-xs text-muted-foreground">Sign in to pay with your Personal Wallet.</p>}
                  {user && walletBalanceLoadError && (
                    <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                      Your wallet balance could not be checked. Wallet payment is disabled until the balance is confirmed.
                      <Button type="button" variant="outline" size="sm" className="ml-2 mt-2" onClick={() => setWalletBalanceReloadKey(key => key + 1)}>
                        Retry balance
                      </Button>
                    </div>
                  )}
                  {paymentMethodsLoading && (
                    <div role="status" aria-live="polite" className="rounded-md border border-border p-3 text-sm text-muted-foreground">
                      <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading available payment methods…
                    </div>
                  )}
                  {paymentMethodsLoadError && (
                    <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                      <p>Payment methods could not be loaded. No payment has been started.</p>
                      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setPaymentMethodsReloadKey(key => key + 1)}>
                        Try again
                      </Button>
                    </div>
                  )}
                  {!paymentMethodsLoading && !paymentMethodsLoadError && eligiblePaymentMethods.length === 0 && (
                    <div role="status" className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-muted-foreground">
                      No external payment provider is currently enabled for this screening and currency. Checkout is unavailable; no payment has been attempted and no pass has been issued. Retry after provider availability is restored or use an eligible existing wallet balance.
                    </div>
                  )}
                  {eligiblePaymentMethods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selectedPayment === m.id}
                      disabled={!m.available}
                      onClick={() => m.available && setSelectedPayment(m.id)}
                      className={`w-full p-3.5 border-2 rounded-xl transition-all flex items-center gap-3 ${
                        selectedPayment === m.id
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <span className="text-xl">🔗</span>
                      <span className="flex-1 text-left text-sm font-medium">{m.name}</span>
                      <span className="text-xs text-muted-foreground">{m.mode === 'live' ? 'Live' : 'Test'}</span>
                      {selectedPayment === m.id && <Check className="w-4 h-4 text-primary" />}
                    </button>
                  ))}
                </div>

                {screening.event_type === 'live' && !isReplay && selectedPayment !== 'personal_wallet' && (
                  <section className="space-y-2 rounded-xl border border-border p-3" aria-labelledby="seat-selection-heading">
                    <div><h3 id="seat-selection-heading" className="text-sm font-semibold">Choose a seat (optional)</h3><p className="text-xs text-muted-foreground">Seat holds require a signed-in account and a real pending external checkout order. Reserving a seat does not collect payment.</p></div>
                    {!user && <p className="text-xs text-muted-foreground">Sign in to reserve a seat. Guest checkout can continue without seat selection.</p>}
                    {seatInventoryLoading && <p role="status" aria-live="polite" className="text-xs text-muted-foreground">Loading seat availability…</p>}
                    {seatInventoryError && <div role="alert" className="space-y-2 text-xs text-destructive"><p>Seat inventory is unavailable. Apply migration 20261220020000_seat_hold_read_and_release.sql before enabling seat selection. Ordinary checkout remains available without a seat.</p><Button type="button" size="sm" variant="outline" onClick={() => setSeatInventoryReloadKey(key => key + 1)}>Retry seat inventory</Button></div>}
                    {!seatInventoryLoading && !seatInventoryError && seatInventory.length === 0 && <p className="text-xs text-muted-foreground">No selectable seats are configured for this public screening.</p>}
                    {user && seatInventory.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Available seats">
                      {seatInventory.map(seat => <button key={seat.id} type="button" disabled={!seat.is_available || seatHoldBusy || Boolean(seatHold)} aria-pressed={selectedSeatId === seat.id} onClick={() => { setSelectedSeatId(seat.id); setSeatHoldError(''); }} className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${selectedSeatId === seat.id ? 'border-primary bg-primary/10' : 'border-border'} ${seat.is_available ? '' : 'cursor-not-allowed opacity-50'}`}>
                        <span className="block font-medium">{seat.section} · {seat.seat_label}</span><span className="block text-muted-foreground">{seat.row_label ? `Row ${seat.row_label} · ` : ''}{seat.price_tier || (seat.is_available ? 'Available' : 'Reserved')}</span>
                      </button>)}
                    </div>}
                    {selectedSeatId && !seatHold && <p className="text-xs text-primary" role="status" aria-live="polite">Selected seat: {seatInventory.find(seat => seat.id === selectedSeatId)?.seat_label}. A server hold is created only after a pending order exists.</p>}
                    {seatHoldError && !seatHold && <p role="alert" className="text-xs text-destructive">{seatHoldError}</p>}
                  </section>
                )}

                {screening.event_type === 'live' && !isReplay && selectedPayment !== 'personal_wallet' && (
                  <section className="space-y-2 rounded-xl border border-border p-3" aria-labelledby="seat-selection-heading">
                    <div><h3 id="seat-selection-heading" className="text-sm font-semibold">Choose a seat (optional)</h3><p className="text-xs text-muted-foreground">Seat holds require a signed-in account and a real pending external checkout order. Reserving a seat does not collect payment.</p></div>
                    {!user && <p className="text-xs text-muted-foreground">Sign in to reserve a seat. Guest checkout can continue without seat selection.</p>}
                    {seatInventoryLoading && <p role="status" aria-live="polite" className="text-xs text-muted-foreground">Loading seat availability…</p>}
                    {seatInventoryError && <div role="alert" className="space-y-2 text-xs text-destructive"><p>Seat inventory is unavailable. Apply migration 20261220020000_seat_hold_read_and_release.sql before enabling seat selection. Ordinary checkout remains available without a seat.</p><Button type="button" size="sm" variant="outline" onClick={() => setSeatInventoryReloadKey(key => key + 1)}>Retry seat inventory</Button></div>}
                    {!seatInventoryLoading && !seatInventoryError && seatInventory.length === 0 && <p className="text-xs text-muted-foreground">No selectable seats are configured for this public screening.</p>}
                    {user && seatInventory.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Available seats">
                      {seatInventory.map(seat => <button key={seat.id} type="button" disabled={!seat.is_available || seatHoldBusy || Boolean(seatHold)} aria-pressed={selectedSeatId === seat.id} onClick={() => { setSelectedSeatId(seat.id); setSeatHoldError(''); }} className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${selectedSeatId === seat.id ? 'border-primary bg-primary/10' : 'border-border'} ${seat.is_available ? '' : 'cursor-not-allowed opacity-50'}`}>
                        <span className="block font-medium">{seat.section} · {seat.seat_label}</span><span className="block text-muted-foreground">{seat.row_label ? `Row ${seat.row_label} · ` : ''}{seat.price_tier || (seat.is_available ? 'Available' : 'Reserved')}</span>
                      </button>)}
                    </div>}
                    {selectedSeatId && !seatHold && <p className="text-xs text-primary" role="status" aria-live="polite">Selected seat: {seatInventory.find(seat => seat.id === selectedSeatId)?.seat_label}. A server hold is created only after a pending order exists.</p>}
                    {seatHoldError && !seatHold && <p role="alert" className="text-xs text-destructive">{seatHoldError}</p>}
                  </section>
                )}

                <div className="flex gap-2.5 pt-2">
                  <Button variant="outline" className="flex-1 rounded-full h-10" onClick={() => setStep('email')}>Back</Button>
                  <Button
                    className="flex-1 rounded-full h-10"
                    onClick={handlePayment}
                    disabled={!selectedPayment || processing || Boolean(seatHold) || (selectedPayment === 'personal_wallet' ? !walletCanPay : !paymentMethods.some(method => method.id === selectedPayment && method.available))}
                  >
                    {processing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {selectedPayment === 'personal_wallet' ? 'Pay with Wallet' : `Pay ${symbol}${total.toLocaleString()}`}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Live payment confirmation */}
          {step === 'confirmation' && livePaid && (
            <Card className="animate-fade-in border-success/30">
              <CardContent className="p-6 sm:p-8 text-center space-y-4">
                <Check className="mx-auto h-10 w-10 text-success" />
                <h2 className="text-xl font-bold">You're in!</h2>
                <p className="text-sm text-muted-foreground">Payment is verified. Your live event ticket is attached to your account, or a secure claim link has been sent to your email if you checked out as a guest.</p>
                <Button asChild className="w-full rounded-full"><Link to="/tickets">Open My Tickets</Link></Button>
                <Button asChild variant="outline" className="w-full rounded-full"><Link to="/cinema">Browse screenings</Link></Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Confirmation */}
          {step === 'confirmation' && confirmation && (
            <Card className="animate-fade-in border-success/30">
              <CardContent className="p-6 sm:p-8 text-center">
                <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4 animate-scale-in">
                  <Check className="w-7 h-7 text-success" />
                </div>
                <h2 className="text-xl font-bold mb-1">You're In! 🎉</h2>
                <p className="text-sm text-muted-foreground mb-5">
                  {confirmation.emailSent ? `A watch link was sent to ${email}.` : `Email delivery has not been confirmed. Use the secure watch link below for ${email}.`}
                </p>

                <div className="bg-secondary/50 p-4 rounded-xl mb-5 text-left space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Movie</span><span className="font-medium">{screening.title}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Location</span><span className="capitalize">{location}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Total charged</span><span className="font-bold text-primary">{confirmation.currency || currency} {Number(confirmation.price ?? total).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Ticket</span><span className="font-mono text-xs">{confirmation.ticketCode}</span></div>
                </div>

                <div className="space-y-2.5">
                  <Button className="w-full rounded-full h-11" asChild>
                    <Link to={`/watch/${confirmation.watchCode}?email=${encodeURIComponent(email)}`}>
                      ▶ Watch Now
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full rounded-full h-10" asChild>
                    <Link to="/tickets">My Tickets</Link>
                  </Button>
                  <Button variant="ghost" className="w-full rounded-full h-10" asChild>
                    <Link to="/">Back to Home</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
