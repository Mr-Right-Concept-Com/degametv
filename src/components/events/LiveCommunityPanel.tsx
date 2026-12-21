import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { loadScreeningCommunity, sendScreeningMessage, moderateScreeningMessage, createScreeningPoll, voteScreeningPoll, reserveScreeningSeat, subscribeScreeningCommunity, type ScreeningChatMessage, type ScreeningPoll, type ScreeningSeat, type SeatReservation, type ScreeningCommunityConnectionState } from '@/services/screeningCommunity';

export function LiveCommunityPanel({ screeningId, host }: { screeningId: string; host: boolean }) {
  const { user } = useAuth();
  const [messages,setMessages] = useState<ScreeningChatMessage[]>([]);
  const [polls,setPolls] = useState<ScreeningPoll[]>([]);
  const [seats,setSeats] = useState<ScreeningSeat[]>([]);
  const [reservations,setReservations] = useState<SeatReservation[]>([]);
  const [ticketId,setTicketId] = useState<string|null>(null);
  const [draft,setDraft] = useState('');
  const [question,setQuestion] = useState('');
  const [options,setOptions] = useState('Yes\nNo');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [connection,setConnection] = useState<ScreeningCommunityConnectionState>('connecting');
  const refresh = useCallback(async()=>{try{const data=await loadScreeningCommunity(screeningId);setMessages(data.messages);setPolls(data.polls);setSeats(data.seats);setReservations(data.reservations);setError('');}catch(e){console.error('screening_community_load_failed',e);setError('Community features are temporarily unavailable.');}},[screeningId]);
  useEffect(()=>{void refresh();const unsubscribe=subscribeScreeningCommunity(screeningId,()=>void refresh(),setConnection);const timer=window.setInterval(()=>void refresh(),12000);return()=>{unsubscribe();window.clearInterval(timer);};},[refresh,screeningId]);
  useEffect(()=>{
    let active = true;
    setTicketId(null);
    if (!user?.id) return () => { active = false; };
    void (async () => {
      const { data, error } = await supabase.from('screening_tickets')
        .select('id')
        .eq('screening_id', screeningId)
        .eq('user_id', user.id)
        .eq('payment_status', 'completed')
        .is('refunded_at', null)
        .gt('expires_at', new Date().toISOString())
        .limit(1)
        .maybeSingle();
      if (active) setTicketId(error ? null : data?.id ?? null);
    })();
    return () => { active = false; };
  }, [screeningId, user?.id]);
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,24rem)]">
    <section className="rounded-2xl border border-border bg-card p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Live chat</h2><span role="status" className="text-xs text-muted-foreground">{connection === 'connected' ? 'Live updates connected' : connection === 'reconnecting' ? 'Reconnecting to live updates…' : connection === 'connecting' ? 'Connecting to live updates…' : 'Live updates disconnected'}</span></div><div className="max-h-80 space-y-2 overflow-y-auto" aria-live="polite">{messages.length?messages.map(m=><article key={m.id} className="rounded-lg bg-muted/40 p-3"><div className="flex justify-between gap-2"><span className="text-xs font-semibold">{m.user_id===user?.id?'You':'Viewer '+m.user_id.slice(0,6)}{m.is_pinned?' · Pinned':''}</span>{host&&<span className="flex gap-1"><Button size="sm" variant="ghost" onClick={async()=>{try{await moderateScreeningMessage(m.id,{is_pinned:!m.is_pinned});await refresh();}catch(e){toast.error(e instanceof Error?e.message:'Moderation failed');}}}>{m.is_pinned?'Unpin':'Pin'}</Button><Button size="sm" variant="ghost" onClick={async()=>{try{await moderateScreeningMessage(m.id,{is_hidden:true});await refresh();}catch(e){toast.error(e instanceof Error?e.message:'Moderation failed');}}}>Hide</Button></span>}</div><p className="mt-1 break-words text-sm">{m.body}</p></article>):<p className="py-5 text-center text-sm text-muted-foreground">No messages yet.</p>}</div><form className="mt-3 flex gap-2" onSubmit={async e=>{e.preventDefault();if(!user?.id)return;setBusy(true);try{await sendScreeningMessage(screeningId,user.id,draft);setDraft('');await refresh();}catch(err){toast.error(err instanceof Error?err.message:'Message failed');}finally{setBusy(false);}}}><Textarea rows={2} maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a message…" disabled={!user||busy}/><Button type="submit" disabled={!user||!draft.trim()||busy}>Send</Button></form></section>
    <aside className="space-y-4"><section className="rounded-2xl border border-border bg-card p-4"><h2 className="mb-3 font-semibold">Live polls</h2>{polls.length?polls.map(p=><div key={p.id} className="mb-3 rounded-lg bg-muted/30 p-3"><p className="mb-2 text-sm font-medium">{p.question}</p>{p.screening_poll_options.slice().sort((a,b)=>a.position-b.position).map(o=><Button key={o.id} variant="outline" className="mb-2 w-full justify-between" disabled={!user||!p.is_active} onClick={async()=>{try{await voteScreeningPoll(p.id,o.id);await refresh();toast.success('Vote recorded');}catch(e){toast.error(e instanceof Error?e.message:'Vote failed');}}}>{o.label}{host&&<span>{p.screening_poll_votes.filter(v=>v.option_id===o.id).length}</span>}</Button>)}</div>):<p className="text-sm text-muted-foreground">No polls published.</p>}{host&&<form className="space-y-2 border-t border-border pt-3" onSubmit={async e=>{e.preventDefault();if(!user?.id)return;try{await createScreeningPoll(screeningId,user.id,question,options.split('\n'));setQuestion('');await refresh();toast.success('Poll published');}catch(err){toast.error(err instanceof Error?err.message:'Poll creation failed');}}}><Input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Poll question"/><Textarea rows={3} value={options} onChange={e=>setOptions(e.target.value)} placeholder="One option per line"/><Button size="sm" type="submit" disabled={!question.trim()}>Publish poll</Button></form>}</section>
    <section className="rounded-2xl border border-border bg-card p-4"><h2 className="mb-2 font-semibold">Seat map</h2>{seats.length?<div className="grid grid-cols-4 gap-2">{seats.map(s=>{const held=reservations.some(r=>r.seat_id===s.id&&(r.status==='confirmed'||(r.status==='held'&&!!r.hold_expires_at&&new Date(r.hold_expires_at)>new Date())));return <Button key={s.id} size="sm" variant={held?'secondary':'outline'} aria-label={`Seat ${s.seat_label}, ${held?'reserved':ticketId?'available to reserve':'requires an active ticket'}`} disabled={held||!ticketId||busy} title={held?'Reserved for you or visible host reservation':ticketId?'Server validates availability and ticket eligibility':'Active verified ticket required'} onClick={async()=>{if(!ticketId)return;setBusy(true);try{await reserveScreeningSeat({screeningId,seatId:s.id,screeningTicketId:ticketId});await refresh();toast.success('Seat confirmed against your ticket');}catch(e){toast.error(e instanceof Error?e.message:'Seat reservation failed');}finally{setBusy(false);}}}>{s.seat_label}</Button>;})}</div>:<p className="text-sm text-muted-foreground">No seat inventory configured.</p>}<p className="mt-3 text-xs text-muted-foreground">Reservations are bound to your verified screening ticket. Availability is checked atomically by the server; other viewers’ reservations are not exposed by the current read policy. Checkout holds require the server checkout flow.</p></section></aside>{(error||connection==='disconnected')&&<div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-muted-foreground"><p>{error || 'Live updates are disconnected. Community data may be stale.'}</p><Button type="button" size="sm" variant="outline" onClick={()=>{setConnection('reconnecting');void refresh();}}>Retry community</Button></div>}</div>;
}

