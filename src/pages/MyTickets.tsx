import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, ExternalLink, CheckCircle, Clock, Ticket, Play, Loader2, Film } from 'lucide-react';
import { Link } from "@/lib/routing/router-compat";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { Tables } from '@/integrations/supabase/types';

type LiveTicketRow = Tables<'tickets'>;
type EntitlementStatus = 'active' | 'pending' | 'expired' | 'refunded' | 'revoked';
type TicketView = {
  id: string; created_at: string; expires_at: string; payment_status: string;
  entitlement_status: EntitlementStatus; is_active: boolean;
  price: number; currency: string | null; email: string; watch_code: string;
  location: string; _kind: 'screening' | 'live';
  screening: { title: string; poster_url: string | null; slug: string } | null;
  stream_id?: string | null; ticket_type?: LiveTicketRow['ticket_type'];
  stream_lifecycle_status?: string | null;
};

function resolveEntitlementStatus(status: string | null, isActive: boolean | null): EntitlementStatus {
  if (status === 'active') return isActive === true ? 'active' : 'expired';
  if (status === 'pending' || status === 'expired' || status === 'refunded' || status === 'revoked') return status;
  return 'revoked';
}

export default function MyTickets() {
  usePageTitle('My Tickets');
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchTickets = async () => {
      if (!user) {
        setTickets([]);
        setLoading(false);
        return;
      }
      setTickets([]);
      setLoading(true);
      try {
        const { error: claimError } = await supabase.rpc('claim_guest_tickets');
        if (claimError) toast.message('Your tickets could not be claimed automatically. Contact support if a purchase is missing.');
        const entitlementResult = await supabase
          .from('user_ticket_entitlements')
          .select('entitlement_id,source_type,screening_id,stream_id,ticket_type,payment_status,purchased_at,valid_until,entitlement_status,is_active')
          .order('purchased_at', { ascending: false });
        if (entitlementResult.error) throw entitlementResult.error;
        const entitlements = entitlementResult.data ?? [];
        const entitlementById = new Map(
          entitlements.flatMap(row => row.entitlement_id ? [[row.entitlement_id, row] as const] : []),
        );
        const screeningIds = [...new Set(entitlements
          .filter(row => row.source_type === 'screening' && row.screening_id)
          .map(row => row.screening_id as string))];
        const liveIds = [...new Set(entitlements
          .filter(row => row.source_type === 'live' && row.entitlement_id)
          .map(row => row.entitlement_id as string))];
        const [legacyResult, liveResult] = await Promise.all([
          screeningIds.length
            ? supabase.from('screening_tickets').select('*, screening:screenings(title,slug,poster_url)').in('id', screeningIds).order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          liveIds.length
            ? supabase.from('tickets').select('*').in('id', liveIds).order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
        ]);
        if (!active) return;
        if (legacyResult.error) toast.error('Some screening tickets could not be loaded.');
        if (liveResult.error) toast.error('Live and replay entitlements could not be loaded.');
        const liveRows: LiveTicketRow[] = liveResult.data ?? [];
        const contentIds = [...new Set(liveRows.map(ticket => ticket.content_id).filter((id): id is string => Boolean(id)))];
        const streamIds = [...new Set(liveRows.map(ticket => ticket.stream_id).filter((id): id is string => Boolean(id)))];
        type ContentSummary = Pick<Tables<'content'>, 'id' | 'title' | 'slug' | 'poster_url'>;
        type StreamSummary = Pick<Tables<'live_streams'>, 'id' | 'title' | 'thumbnail_url' | 'lifecycle_status'>;
        let contentRows: ContentSummary[] = [];
        let streamRows: StreamSummary[] = [];
        if (contentIds.length) {
          const result = await supabase.from('content').select('id,title,slug,poster_url').in('id', contentIds);
          if (result.error) toast.error('Some ticket titles could not be loaded.');
          else contentRows = result.data ?? [];
        }
        if (streamIds.length) {
          const result = await supabase.from('live_streams').select('id,title,thumbnail_url,lifecycle_status').in('id', streamIds);
          if (result.error) toast.error('Some event details could not be loaded.');
          else streamRows = result.data ?? [];
        }
        if (!active) return;
        const contentMap = new Map(contentRows.map(row => [row.id, row]));
        const streamMap = new Map(streamRows.map(row => [row.id, row]));
        const legacyRows: TicketView[] = (legacyResult.data ?? []).flatMap(ticket => {
          const entitlement = entitlements.find(row => row.source_type === 'screening' && row.screening_id === ticket.screening_id && row.entitlement_id);
          if (!entitlement) return [];
          return [{
            id: ticket.id, created_at: ticket.created_at, expires_at: ticket.expires_at,
            payment_status: entitlement.payment_status ?? ticket.payment_status,
            entitlement_status: resolveEntitlementStatus(entitlement.entitlement_status, entitlement.is_active),
            is_active: entitlement.is_active === true,
            price: ticket.price, currency: ticket.currency,
            email: ticket.email, watch_code: ticket.watch_code, location: ticket.location,
            _kind: 'screening' as const, screening: ticket.screening,
          }];
        });
        const normalizedLiveRows: TicketView[] = liveRows.flatMap(ticket => {
          const entitlement = entitlementById.get(ticket.id);
          if (!entitlement) return [];
          const content = ticket.content_id ? contentMap.get(ticket.content_id) : undefined;
          const stream = ticket.stream_id ? streamMap.get(ticket.stream_id) : undefined;
          return [{
            id: ticket.id, created_at: ticket.created_at, expires_at: ticket.valid_until,
            payment_status: entitlement.payment_status ?? 'paid',
            entitlement_status: resolveEntitlementStatus(entitlement.entitlement_status, entitlement.is_active),
            is_active: entitlement.is_active === true,
            price: ticket.price, currency: ticket.currency,
            email: ticket.guest_email ?? user.email ?? '', watch_code: '', location: 'Live event',
            _kind: 'live' as const, stream_id: ticket.stream_id, ticket_type: ticket.ticket_type,
            stream_lifecycle_status: stream?.lifecycle_status ?? null,
            screening: { title: content?.title ?? stream?.title ?? 'Live event', poster_url: content?.poster_url ?? stream?.thumbnail_url ?? null, slug: content?.slug ?? '' },
          }];
        });
        setTickets([...legacyRows, ...normalizedLiveRows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)));
      } catch {
        if (active) toast.error('Your tickets could not be loaded. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchTickets();
    return () => { active = false; };
  }, [user]);

  const activeTickets = tickets.filter(t => t.entitlement_status === 'active' && t.is_active);
  const expiredTickets = tickets.filter(t => ['expired', 'refunded', 'revoked'].includes(t.entitlement_status));
  const pendingTickets = tickets.filter(t => t.entitlement_status === 'pending');

  const copyLink = async (watchCode: string, email: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/watch/${watchCode}?email=${encodeURIComponent(email)}`);
      toast.success('Watch link copied!');
    } catch {
      toast.error('Could not copy the watch link on this device.');
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="py-6 sm:py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold mb-0.5">My Tickets</h1>
            <p className="text-sm text-muted-foreground">Access your purchased films, live events and replays</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: 'Active', value: activeTickets.length, icon: CheckCircle, color: 'text-success' },
              { label: 'Pending', value: pendingTickets.length, icon: Clock, color: 'text-warning' },
              { label: 'Expired', value: expiredTickets.length, icon: Ticket, color: 'text-muted-foreground' },
            ].map((s) => (
              <div key={s.label} className="p-3 sm:p-4 rounded-xl bg-secondary/50 text-center">
                <s.icon className={`w-5 h-5 mx-auto mb-1 ${s.color}`} />
                <p className="text-lg sm:text-2xl font-bold">{s.value}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {tickets.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Film className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <h3 className="font-bold mb-1">No Tickets Yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Start watching exclusive Nollywood premieres</p>
                <Button className="rounded-full" asChild>
                  <Link to="/cinema">Browse Screenings</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Tabs defaultValue="active">
              <TabsList className="mb-4">
                <TabsTrigger value="active">Active ({activeTickets.length})</TabsTrigger>
                <TabsTrigger value="pending">Pending ({pendingTickets.length})</TabsTrigger>
                <TabsTrigger value="expired">Expired ({expiredTickets.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="space-y-3">
                {activeTickets.map((t) => (
                  <TicketCard key={t.id} ticket={t} onCopy={copyLink} type="active" />
                ))}
              </TabsContent>

              <TabsContent value="pending" className="space-y-3">
                {pendingTickets.map((t) => (
                  <TicketCard key={t.id} ticket={t} onCopy={copyLink} type="pending" />
                ))}
              </TabsContent>

              <TabsContent value="expired" className="space-y-3">
                {expiredTickets.map((t) => (
                  <TicketCard key={t.id} ticket={t} onCopy={copyLink} type="expired" />
                ))}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </MainLayout>
  );
}

function TicketCard({ ticket, onCopy, type }: { ticket: TicketView; onCopy: (wc: string, email: string) => void; type: 'active' | 'pending' | 'expired' }) {
  const movieTitle = ticket.screening?.title || 'Movie';
  const symbol = ticket.currency === 'NGN' ? '₦' : '$';

  return (
    <Card className={`transition-all active:scale-[0.99] ${
      type === 'active' ? 'border-success/30' : type === 'pending' ? 'border-warning/30' : 'opacity-60'
    }`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3 mb-3">
          {ticket.screening?.poster_url && (
            <div className="w-14 h-20 rounded-lg overflow-hidden shrink-0">
              <img src={ticket.screening.poster_url} alt={movieTitle} className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm line-clamp-1">{movieTitle}</h3>
            <p className="text-xs text-muted-foreground capitalize">{ticket._kind === 'live' ? `${ticket.ticket_type} access` : ticket.location}</p>
            <p className="text-sm font-bold text-primary mt-1">{symbol}{Number(ticket.price).toLocaleString()}</p>
          </div>
          <Badge variant={type === 'active' ? 'default' : type === 'pending' ? 'secondary' : 'outline'} className="text-[10px] shrink-0">
            {type === 'active' ? 'Active' : type === 'pending' ? (ticket.payment_status === 'paid' ? 'Upcoming' : 'Pending') :
              ticket.entitlement_status === 'refunded' ? 'Refunded' : ticket.entitlement_status === 'revoked' ? 'Revoked' : 'Expired'}
          </Badge>
        </div>

        {type === 'active' && ticket._kind === 'live' && (
          ticket.stream_id
            ? <Button size="sm" className="w-full rounded-full h-9 text-xs" asChild><Link to={`/live/watch/${ticket.stream_id}?mode=${ticket.ticket_type === 'replay' || (ticket.ticket_type === 'live' && ticket.stream_lifecycle_status === 'REPLAY_AVAILABLE') ? 'replay' : 'live'}`}><Play className="w-3.5 h-3.5 mr-1" /> {ticket.ticket_type === 'replay' || (ticket.ticket_type === 'live' && ticket.stream_lifecycle_status === 'REPLAY_AVAILABLE') ? 'Watch Replay' : 'Open Event'}</Link></Button>
            : <Button size="sm" className="w-full rounded-full h-9 text-xs" disabled>Event stream is not ready</Button>
        )}
        {type === 'active' && ticket._kind !== 'live' && (
          ticket.watch_code
            ? <div className="flex gap-2">
                <Button size="sm" className="flex-1 rounded-full h-9 text-xs" asChild>
                  <Link to={`/watch/${ticket.watch_code}?email=${encodeURIComponent(ticket.email)}`}>
                    <Play className="w-3.5 h-3.5 mr-1" /> Watch Now
                  </Link>
                </Button>
                <Button variant="outline" size="sm" className="rounded-full h-9" onClick={() => onCopy(ticket.watch_code, ticket.email)}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            : <p className="text-xs text-muted-foreground">Your pass is active. Open the secure ticket link sent to your email to start playback.</p>
        )}

        {type === 'expired' && ticket._kind !== 'live' && ticket.entitlement_status === 'expired' && ticket.screening?.slug && (
          <Button variant="outline" size="sm" className="w-full rounded-full h-9 text-xs" asChild>
            <Link to={`/buy/${ticket.screening.slug}`}>Buy Again</Link>
          </Button>
        )}

        <p className="text-[10px] text-muted-foreground mt-2">
          {type === 'active' ? `Expires ${new Date(ticket.expires_at).toLocaleDateString()}` :
           type === 'pending' ? (ticket.payment_status === 'paid' ? 'Paid — access starts when the event opens' : 'Awaiting payment confirmation') :
           ticket.entitlement_status === 'refunded' ? 'This purchase was refunded' :
           ticket.entitlement_status === 'revoked' ? 'This pass was revoked' :
           `Expired ${new Date(ticket.expires_at).toLocaleDateString()}`}
        </p>
      </CardContent>
    </Card>
  );
}
