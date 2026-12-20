import { useCallback,useEffect,useState } from 'react';
import { Link } from "@/lib/routing/router-compat";
import { StudioLayout } from '@/components/studio/StudioLayout';
import { Card,CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Film,Upload,Loader2,ExternalLink,CalendarDays,Radio } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';
type Title=Pick<Tables<'content'>,'id'|'title'|'type'|'status'|'created_at'|'poster_url'|'description'|'genres'|'duration'|'release_date'>;
type Event=Pick<Tables<'screenings'>,'id'|'content_id'|'screening_date'|'event_type'|'status'>;
type ReleaseDomain=Pick<Tables<'release_domains'>,'id'|'content_id'|'hostname'|'status'>;

export default function StudioMovies(){
 usePageTitle('Studio: My Catalogue');const {user}=useAuth();const [titles,setTitles]=useState<Title[]>([]);const [events,setEvents]=useState<Event[]>([]);const [loading,setLoading]=useState(true);const [busy,setBusy]=useState<string|null>(null);const [loadError,setLoadError]=useState<string|null>(null);
 const [domains,setDomains]=useState<ReleaseDomain[]>([]);const [scheduling,setScheduling]=useState<Title|null>(null);const [date,setDate]=useState('');const [basePrice,setBasePrice]=useState('');const [baseCurrency,setBaseCurrency]=useState<string|null>(null);
 const load=useCallback(async()=>{if(!user?.id){setLoading(false);return;}setLoading(true);setLoadError(null);
  const [{data,error},{data:studio,error:studioError}]=await Promise.all([
   supabase.from('content').select('id,title,type,status,created_at,poster_url,description,genres,duration,release_date').eq('creator_id',user.id).order('created_at',{ascending:false}),
   supabase.from('studio_accounts').select('base_currency').eq('user_id',user.id).maybeSingle(),
  ]);
  if(error){setLoadError('Your creator catalogue could not be loaded.');setTitles([]);setEvents([]);setDomains([]);setLoading(false);return;}
  if(studioError){setLoadError('Your platform base currency could not be verified. Event scheduling is unavailable until it can be confirmed.');setBaseCurrency(null);}
  else setBaseCurrency(studio?.base_currency ?? null);
  const rows=data ?? [];setTitles(rows);
  const ids=rows.map(x=>x.id);if(ids.length){
   const [{data:eventRows,error:eventError},{data:domainRows,error:domainError}]=await Promise.all([supabase.from('screenings').select('id,content_id,screening_date,event_type,status').in('content_id',ids).order('screening_date',{ascending:true}),supabase.from('release_domains').select('id,content_id,hostname,status').in('content_id',ids)]);
   setEvents(eventRows ?? []);setDomains(domainRows ?? []);
   if(eventError||domainError)setLoadError('Some event or release-site details could not be loaded.');
  }else{setEvents([]);setDomains([]);}
  setLoading(false);
 },[user?.id]);
 useEffect(()=>{void load();},[load]);
 const publish=async(id:string)=>{setBusy(id);const {data,error}=await supabase.rpc('publish_creator_content',{p_content_id:id});setBusy(null);if(error){const m=error.message;toast.error(m.includes('content_poster_required')?'Add a poster before publishing.':m.includes('content_master_required')?'Upload the private master video before publishing.':m.includes('rights_declaration_required')?'Add your distribution-rights declaration.':m.includes('approved_creator_required')?'Creator verification and approval are required.':m.includes('master_media_missing')?'Your private master is missing. Re-upload it.':'Publishing failed. Check required assets and creator access.');return;}toast.success('Published to the shared DeGameTV catalogue.');await load();};
 const provisionSite=async(title:Title)=>{setBusy(title.id);const {data,error}=await supabase.rpc('register_release_domain',{p_content_id:title.id,p_subdomain:title.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,63),p_branding:{}});setBusy(null);if(error){toast.error(error.message||'Release site could not be provisioned.');return;}toast.success('Release storefront provisioned.');await load();};
 const schedule=async()=>{if(!scheduling)return;const amount=Number(basePrice),when=new Date(date);if(!baseCurrency||!date||!basePrice.trim()||!Number.isFinite(amount)||amount<0||Number.isNaN(when.getTime())||when.getTime()<Date.now()+15*60*1000){toast.error('Verify the platform base currency, enter a non-negative price, and choose an event time at least 15 minutes ahead.');return;}
  setBusy(scheduling.id);const {error}=await supabase.rpc('create_creator_screening',{p_content_id:scheduling.id,p_screening_date:when.toISOString(),p_location_pricing:{base:amount,currency:baseCurrency},p_event_type:scheduling.type==='live'?'live':scheduling.type==='series'?'series':'film',p_slug:scheduling.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)+'-'+crypto.randomUUID().slice(0,8)});setBusy(null);
  if(error){toast.error(error.message.includes('published_content_required')?'Publish this title first.':error.message.includes('approved_creator_required')?'Creator approval is required.':error.message.includes('creator_price_must_use_current_platform_base_currency')?'Your price currency no longer matches the platform base currency. Refresh and try again.':'The event could not be scheduled.');return;}
  toast.success('Event scheduled on your published title.');setScheduling(null);setDate('');setBasePrice('');await load();
 };
 return <StudioLayout title="My Catalogue" description="Manage the same titles audiences discover in Virtual Cinema." actions={<Button asChild size="sm"><Link to="/studio/create"><Upload className="mr-2 h-4 w-4"/>Create title</Link></Button>}>
 <div className="mb-5 rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">Your catalogue is scoped to titles owned by your creator account. Draft, review and publication actions remain governed by the canonical content lifecycle.</div>
 {loadError&&<div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 p-4 text-sm"><p className="text-destructive">{loadError}</p><Button type="button" size="sm" variant="outline" onClick={()=>void load()}>Retry</Button></div>}
 {loading?<div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin"/></div>:titles.length===0?<div className="py-20 text-center"><Film className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30"/><h3 className="mb-2 font-semibold">No titles in your catalogue yet</h3><p className="mx-auto max-w-lg text-sm text-muted-foreground">Create your first title. Drafts, review status and publishing actions will appear here when available under your creator permissions.</p><Button asChild className="mt-4"><Link to="/studio/create">Create title</Link></Button></div>:<div className="grid gap-4">{titles.map(m=>{const event=events.find(e=>e.content_id===m.id);return <Card key={m.id} className="overflow-hidden"><CardContent className="flex gap-4 p-4">
 {m.poster_url?<img src={m.poster_url} alt={m.title} className="h-28 w-20 shrink-0 rounded-lg object-cover"/>:<div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg bg-secondary"><Film className="h-6 w-6 text-muted-foreground"/></div>}
 <div className="min-w-0 flex-1"><div className="mb-1 flex flex-wrap items-center justify-between gap-2"><h3 className="truncate text-sm font-semibold">{m.title}</h3><Badge variant={m.status==='published'?'default':'secondary'}>{m.status}</Badge></div><p className="mb-2 text-xs capitalize text-muted-foreground">{m.type} · {new Date(m.created_at).toLocaleDateString()}</p>{m.description&&<p className="mb-2 line-clamp-2 text-xs text-muted-foreground">{m.description}</p>}<div className="flex flex-wrap gap-2">
 {m.status!=='published'&&<Button size="sm" className="h-8" disabled={busy===m.id} onClick={()=>void publish(m.id)}>{busy===m.id?<Loader2 className="h-3 w-3 animate-spin"/>:'Publish title'}</Button>}
 {m.status==='published'&&<Button size="sm" variant="outline" className="h-8" asChild><Link to={'/content/'+m.id}><ExternalLink className="mr-1 h-3 w-3"/>Public page</Link></Button>}
 {m.status==='published'&&!domains.some(d=>d.content_id===m.id)&&<Button size="sm" variant="outline" className="h-8" disabled={busy===m.id} onClick={()=>void provisionSite(m)}>{busy===m.id?<Loader2 className="h-3 w-3 animate-spin"/>:'Create release site'}</Button>}
 {domains.filter(d=>d.content_id===m.id).map(d=><a key={d.id} href={'https://'+d.hostname} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center rounded-md border px-3 text-xs">{d.hostname} · {d.status}</a>)}
 {m.status==='published'&&<Button size="sm" variant="outline" className="h-8" onClick={()=>setScheduling(m)}><CalendarDays className="mr-1 h-3 w-3"/>Schedule event</Button>}
 {m.type==='live'&&<Button size="sm" variant="outline" className="h-8" asChild><Link to="/studio/live"><Radio className="mr-1 h-3 w-3"/>Go Live</Link></Button>}
 {event&&<Badge variant="outline">{event.status} · {event.screening_date?new Date(event.screening_date).toLocaleString():'TBA'}</Badge>}
 </div></div></CardContent></Card>;})}</div>}
 {scheduling&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setScheduling(null);}}><section role="dialog" aria-modal="true" className="w-full max-w-lg space-y-4 rounded-2xl border bg-background p-6 shadow-2xl"><div><h2 className="text-lg font-semibold">Schedule premiere or live event</h2><p className="text-sm text-muted-foreground">{scheduling.title}</p></div><div className="space-y-2"><label className="text-sm font-medium">Date and time</label><input type="datetime-local" value={date} onChange={e=>setDate(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"/></div><div className="space-y-2"><label className="text-sm">Price in platform base currency {baseCurrency ? `(${baseCurrency})` : ''}</label><input type="number" min="0" step="0.01" value={basePrice} onChange={e=>setBasePrice(e.target.value)} disabled={!baseCurrency} className="h-10 w-full rounded-md border bg-background px-3 disabled:opacity-50"/>{!baseCurrency&&<p role="alert" className="text-xs text-destructive">Platform base currency is unavailable. Scheduling is disabled until it can be verified.</p>}</div><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setScheduling(null)}>Cancel</Button><Button disabled={!!busy} onClick={()=>void schedule()}>{busy?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:null}Schedule</Button></div></section></div>}
 </StudioLayout>;
}