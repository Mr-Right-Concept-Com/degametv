import { useEffect, useState } from 'react';
import { Link } from "@/lib/routing/router-compat";
import { StudioLayout } from '@/components/studio/StudioLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Film, Upload, CalendarDays, Eye, DollarSign, Loader2 } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { TierUpgradeCard } from '@/components/studio/TierUpgradeCard';
import { ChallengeWorkspace } from '@/components/studio/ChallengeWorkspace';
import { pendingOrganizationPageBinding } from '@/domains/creator-platform/contracts';
import type { Tables } from '@/integrations/supabase/types';

type ContentRow=Pick<Tables<'content'>,'id'|'title'|'type'|'status'|'created_at'|'view_count'>;
type EventRow=Pick<Tables<'screenings'>,'id'|'title'|'screening_date'|'event_type'|'status'>;
export default function StudioDashboard(){
 usePageTitle('Studio: Dashboard');const {user}=useAuth();
 const userId=user?.id;
 const organizationPageBinding=pendingOrganizationPageBinding(null);
 const [items,setItems]=useState<ContentRow[]>([]);const [events,setEvents]=useState<EventRow[]>([]);
 const [earnings,setEarnings]=useState<Record<string,number>>({});const [loading,setLoading]=useState(true);const [loadErrors,setLoadErrors]=useState<string[]>([]);const [reloadKey,setReloadKey]=useState(0);const [dataOwnerId,setDataOwnerId]=useState<string|null>(null);
 useEffect(()=>{let active=true;
  if(!userId){setDataOwnerId(null);setItems([]);setEvents([]);setEarnings({});setLoadErrors([]);setLoading(false);return()=>{active=false;};}
  setDataOwnerId(null);setLoading(true);setLoadErrors([]);setItems([]);setEvents([]);setEarnings({});
  (async()=>{const issues:string[]=[];
   try{
    const [content,ledger]=await Promise.all([
     supabase.from('content').select('id,title,type,status,created_at,view_count').eq('creator_id',userId).order('created_at',{ascending:false}).limit(100),
     supabase.rpc('wallet_balance_by_currency', { _user_id: userId })
    ]);
    if(!active)return;
    const titles=content.data??[];
    if(content.error){issues.push('Content');setItems([]);}else setItems(titles);
    if(ledger.error){issues.push('Earnings');setEarnings({});}
    else setEarnings((ledger.data||[]).reduce((a,row)=>{const currency=String(row.currency||'').toUpperCase();if(/^[A-Z]{3}$/.test(currency))a[currency]=(a[currency]||0)+(Number(row.withdrawable)||0);return a;},{} as Record<string,number>));
    const ids=titles.map(item=>item.id);
    if(content.error){issues.push('Events');setEvents([]);}
    else if(ids.length){
     const {data:screenings,error:screeningError}=await supabase.from('screenings').select('id,title,screening_date,event_type,status').in('content_id',ids).order('screening_date',{ascending:true}).limit(10);
     if(!active)return;
     if(screeningError){issues.push('Events');setEvents([]);}else setEvents(screenings??[]);
    }else setEvents([]);
    if(active)setLoadErrors(issues);
   }catch(error){
    console.error('creator_dashboard_load_failed',error);
    if(active){setItems([]);setEvents([]);setEarnings({});setLoadErrors(['Dashboard data']);}
   }finally{if(active){setLoading(false);setDataOwnerId(userId);}}
  })();return()=>{active=false;};},[userId,reloadKey]);
 const retryDashboard=()=>{setLoading(true);setLoadErrors([]);setReloadKey(key=>key+1);};
 const hasCurrentDashboardData=Boolean(userId&&dataOwnerId===userId);
 const visibleItems=hasCurrentDashboardData?items.filter(x=>x.status==='published'):[];
 const visibleEvents=hasCurrentDashboardData?events:[];
 const visibleEarnings=hasCurrentDashboardData?earnings:{};
 const visibleLoadErrors=hasCurrentDashboardData?loadErrors:[];
 const dashboardLoading=loading||!hasCurrentDashboardData;
 const views=visibleItems.reduce((n,x)=>n+(x.view_count||0),0);
 const earningsLabel=Object.entries(visibleEarnings).sort(([a],[b])=>a.localeCompare(b)).map(([currency,amount])=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(amount);}catch{return currency+' '+amount.toLocaleString();}}).join(' · ')||'—';
 const contentUnavailable=visibleLoadErrors.includes('Content')||visibleLoadErrors.includes('Dashboard data');
 const earningsUnavailable=visibleLoadErrors.includes('Earnings')||visibleLoadErrors.includes('Dashboard data');
 const eventsUnavailable=visibleLoadErrors.includes('Events')||visibleLoadErrors.includes('Dashboard data');
 return <StudioLayout title="Creator Studio" description="One workspace for your catalogue, releases, live events and earnings.">
  {visibleLoadErrors.length>0&&<div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"><p className="text-destructive">Some dashboard data is unavailable ({visibleLoadErrors.join(', ')}). Totals are not being reported as zero.</p><Button type="button" size="sm" variant="outline" onClick={retryDashboard}>Retry</Button></div>}
  {hasCurrentDashboardData&&<div className="mb-6"><TierUpgradeCard/></div>}
  <div role="status" className="mb-4 rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">{organizationPageBinding.page.status === "pending" ? organizationPageBinding.page.reason : "Canonical Organization Page connected."} Organization identity and dashboard continue to use one shared Page contract.</div>
  <div className="mb-6 flex flex-wrap gap-3"><Button asChild variant="outline"><Link to="/studio/page"><span className="mr-2">▣</span>Organization Page</Link></Button><Button asChild><Link to="/studio/create"><Upload className="mr-2 h-4 w-4"/>Create & publish</Link></Button><Button asChild variant="outline"><Link to="/studio/movies"><Film className="mr-2 h-4 w-4"/>My catalogue</Link></Button></div>
  <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
   {[{label:'Published titles',value:dashboardLoading?'Loading…':contentUnavailable?'Unavailable':visibleItems.length,icon:Film},{label:'Screenings',value:dashboardLoading?'Loading…':eventsUnavailable?'Unavailable':visibleEvents.length,icon:CalendarDays},{label:'Content views',value:dashboardLoading?'Loading…':contentUnavailable?'Unavailable':views.toLocaleString(),icon:Eye},{label:'Available balance',value:dashboardLoading?'Loading…':earningsUnavailable?'Unavailable':earningsLabel,icon:DollarSign}].map(s=><Card key={s.label}><CardContent className="pt-5"><s.icon className="mb-2 h-5 w-5 text-primary"/><p className="text-xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></CardContent></Card>)}
  </div>
  <div className="grid gap-6 lg:grid-cols-2">
   <Card><CardContent className="p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Published catalogue</h2><Button asChild size="sm" variant="ghost"><Link to="/studio/movies">View all</Link></Button></div>
   {dashboardLoading?<div role="status" aria-label="Loading published catalogue"><Loader2 aria-hidden="true" className="h-5 w-5 animate-spin"/></div>:contentUnavailable?<p role="alert" className="py-8 text-center text-sm text-destructive">Your catalogue could not be loaded. Retry to check again.</p>:visibleItems.length===0?<div className="py-8 text-center"><p className="text-sm text-muted-foreground">No published titles yet. Drafts and pending submissions are managed in My Catalogue.</p></div>:<div className="space-y-3">{visibleItems.slice(0,6).map(x=><div key={x.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-medium">{x.title}</p><p className="text-xs capitalize text-muted-foreground">{x.type} · {new Date(x.created_at).toLocaleDateString()}</p></div><Badge variant={x.status==='published'?'default':'secondary'}>{x.status}</Badge></div>)}</div>}</CardContent></Card>
   <Card><CardContent className="p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Your upcoming events</h2><Button asChild size="sm" variant="ghost"><Link to="/studio/live/manage">Manage live</Link></Button></div>
   {dashboardLoading?<div role="status" aria-label="Loading scheduled events"><Loader2 aria-hidden="true" className="h-5 w-5 animate-spin"/></div>:eventsUnavailable?<p role="alert" className="py-8 text-center text-sm text-destructive">Your events could not be loaded. Retry to check again.</p>:visibleEvents.length===0?<div className="py-8 text-center"><CalendarDays className="mx-auto mb-3 h-8 w-8 text-muted-foreground"/><p className="text-sm text-muted-foreground">No scheduled screenings or premieres yet.</p></div>:<div className="space-y-3">{visibleEvents.map(e=><div key={e.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{e.screening_date?new Date(e.screening_date).toLocaleString():'Date to be announced'}</p></div><Badge variant="outline">{e.event_type||e.status}</Badge></div>)}</div>}</CardContent></Card>
  </div>
  <ChallengeWorkspace />
 </StudioLayout>;
}