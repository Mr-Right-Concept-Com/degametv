import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProviderRegistryPanel } from "@/components/admin/ProviderRegistryPanel";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";

type EmailTemplateRow = Tables<"email_templates">;
type EmailBrandThemeRow = Tables<"email_brand_themes">;
type EmailEventAssignmentRow = Tables<"email_event_assignments">;
type EmailDeliveryAttemptRow = Tables<"email_delivery_attempts">;
type EmailTemplateVersionRow = Tables<"email_template_versions">;
type EmailEventAssignmentWithTemplate = EmailEventAssignmentRow & {
  email_templates: Pick<EmailTemplateRow, "id" | "slug" | "name"> | null;
};
type EmailDeliverySummary = Pick<
  EmailDeliveryAttemptRow,
  "id" | "event_key" | "template_slug" | "provider_key" | "provider_message_id" |
  "status" | "rendered_subject" | "error_code" | "created_at" | "updated_at"
>;
type EmailTemplateDraft = Pick<
  EmailTemplateRow,
  "slug" | "name" | "category" | "description" | "subject" | "sender_display_name" |
  "sender_email" | "reply_to" | "html_body" | "text_body" | "variables_schema" |
  "status" | "version" | "theme_id"
> & { id?: string };
const db = supabase;
const tabs = ["Email Templates","Template Designer","Template Assignment","Email Provider Settings","Delivery Monitoring"] as const;
type Tab = typeof tabs[number];
const emptyTemplate = { slug:"",name:"",category:"transactional",description:"",subject:"",sender_display_name:"DeGame",sender_email:"",reply_to:"",html_body:"<h1>Hello {{user_name}}</h1>",text_body:"Hello {{user_name}}",variables_schema:{},status:"draft",version:1,theme_id:null as string|null };
const eventKeys = ["auth.signup","auth.verify_email","auth.password_reset","auth.invite","auth.magiclink","auth.email_change","creator.onboarding","payment.receipt","live_event.ticket","live_event.reminder","system.notification"];
const sample = (schema: Json | null | undefined): Record<string, string> => {
 if (!schema || typeof schema !== "object" || Array.isArray(schema)) return {};
 const definitions = schema as Record<string, Json>;
 return Object.fromEntries(Object.entries(definitions).map(([key, value]) => {
  const definition = value && typeof value === "object" && !Array.isArray(value)
   ? value as Record<string, Json>
   : {};
  const sampleValue = definition.sample;
  return [key, typeof sampleValue === "string" || typeof sampleValue === "number" || typeof sampleValue === "boolean"
   ? String(sampleValue)
   : "Sample"];
 }));
};
export default function EmailSettings(){
 const [tab,setTab]=useState<Tab>("Email Templates");
 const [templates,setTemplates]=useState<EmailTemplateRow[]>([]);
 const [themes,setThemes]=useState<EmailBrandThemeRow[]>([]);
 const [assignments,setAssignments]=useState<EmailEventAssignmentWithTemplate[]>([]);
 const [messages,setMessages]=useState<EmailDeliverySummary[]>([]);
 const [versions,setVersions]=useState<EmailTemplateVersionRow[]>([]);
 const [editing,setEditing]=useState<EmailTemplateDraft|null>(null);
 const [theme,setTheme]=useState<EmailBrandThemeRow|null>(null);
 const [preview,setPreview]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [testTo,setTestTo]=useState("");
 const [testEvent,setTestEvent]=useState("auth.verify_email");
 const [testCredentialMode,setTestCredentialMode]=useState<"test"|"live">("test");
 const [deliveryFilter,setDeliveryFilter]=useState("all");
 const [previewViewport,setPreviewViewport]=useState<"desktop"|"mobile">("desktop");
 const load=useCallback(async()=>{
  setBusy(true);setNotice("");
  const [t,th,a,m]=await Promise.all([
   db.from("email_templates").select("*").order("updated_at",{ascending:false}),
   db.from("email_brand_themes").select("*").order("is_default",{ascending:false}),
   db.from("email_event_assignments").select("*,email_templates(id,slug,name)").order("event_key"),
   db.from("email_delivery_attempts").select("id,event_key,template_slug,provider_key,provider_message_id,status,rendered_subject,error_code,created_at,updated_at").order("updated_at",{ascending:false}).limit(100)
  ]);
  const error=t.error||th.error||a.error||m.error;
  if(error)setNotice(error.message||"Some email management data could not be loaded.");
  setTemplates(t.data??[]);setThemes(th.data??[]);setAssignments(a.data??[]);setMessages(m.data??[]);
  const selectedTheme=(th.data??[]).find(x=>x.is_default)??(th.data??[])[0]??null;
  setTheme(selectedTheme?{
   ...selectedTheme,
   primary_color:["#e8b84a","#ed1c18"].includes((selectedTheme.primary_color??"").toLowerCase())?"#FFB400":selectedTheme.primary_color,
   secondary_color:(selectedTheme.secondary_color??"").toLowerCase()==="#101820"?"#171717":selectedTheme.secondary_color,
   background_color:["#f4f5f7","#ffffff"].includes((selectedTheme.background_color??"").toLowerCase())?"#080808":selectedTheme.background_color,
   surface_color:(selectedTheme.surface_color??"").toLowerCase()==="#ffffff"?"#171717":selectedTheme.surface_color,
   text_color:["#17191c","#171923","#1f2937"].includes((selectedTheme.text_color??"").toLowerCase())?"#FFFFFF":selectedTheme.text_color,
   font_family:["arial","inter"].includes((selectedTheme.font_family??"").toLowerCase())?"Poppins":selectedTheme.font_family,
  }:null);
  setBusy(false);
 },[]);
 useEffect(()=>{void load()},[load]);
 const startNew=()=>{setEditing({...emptyTemplate,theme_id:theme?.id??null})};
 const updateTheme=(patch:Partial<EmailBrandThemeRow>)=>setTheme(current=>current?{...current,...patch}:current);
 const openEditor=async(row:EmailTemplateRow)=>{setEditing(row);const result=await db.from("email_template_versions").select("*").eq("template_id",row.id).order("version",{ascending:false});setVersions(result.data??[]);if(result.error)setNotice(result.error.message);};
 const saveTemplate=async()=>{
  if(!editing)return;
  setBusy(true);
  const payload={...editing,status:editing.status==="published"?"draft":editing.status,updated_at:new Date().toISOString()};
  const result=editing.id?await db.from("email_templates").update(payload).eq("id",editing.id).select().single():await db.from("email_templates").insert(payload).select().single();
  setBusy(false);
  if(result.error){setNotice(result.error.message);return;}
  setEditing(null);setNotice("Template saved in DeGame's registry.");await load();
 };
 const publish=async(row:EmailTemplateRow)=>{
  setBusy(true);
  const history=await db.from("email_template_versions").select("id",{count:"exact",head:true}).eq("template_id",row.id);
  const nextVersion=(history.count??0)===0?1:Number(row.version||0)+1;
  const {error:versionError}=await db.from("email_template_versions").insert({template_id:row.id,version:nextVersion,subject:row.subject,html_body:row.html_body,text_body:row.text_body});
  if(versionError){setBusy(false);setNotice(versionError.message);return;}
  const {error}=await db.from("email_templates").update({status:"published",version:nextVersion,updated_at:new Date().toISOString()}).eq("id",row.id);
  setBusy(false);if(error){setNotice(error.message);return;}setNotice("Published version "+nextVersion+".");await load();
 };
 const duplicate=async(row:EmailTemplateRow)=>{
  const {id,created_at,updated_at,...copy}=row;
  const result=await db.from("email_templates").insert({...copy,slug:row.slug+"-copy-"+Date.now().toString(36),name:row.name+" copy",status:"draft",version:1}).select().single();
  if(result.error)setNotice(result.error.message);else{setEditing(result.data);setNotice("Duplicate created as a draft.");await load();}
 };
 const archive=async(row:EmailTemplateRow)=>{if(!window.confirm("Archive "+row.name+"? Existing delivery history will be preserved."))return;const {error}=await db.from("email_templates").update({status:"archived",updated_at:new Date().toISOString()}).eq("id",row.id);setNotice(error?.message??"Template archived.");await load();};
 const saveTheme=async()=>{if(!theme)return;const {error}=await db.from("email_brand_themes").update({...theme,updated_at:new Date().toISOString()}).eq("id",theme.id);setNotice(error?.message??"Brand theme saved.");await load();};
 const assign=async(event_key:string,template_id:string)=>{const {error}=await db.from("email_event_assignments").upsert({event_key,template_id,is_enabled:true,updated_at:new Date().toISOString()},{onConflict:"event_key"});setNotice(error?.message??"Event assignment saved.");await load();};
 const toggleAssignment=async(row:EmailEventAssignmentRow)=>{const {error}=await db.from("email_event_assignments").update({is_enabled:!row.is_enabled,updated_at:new Date().toISOString()}).eq("event_key",row.event_key);setNotice(error?.message??"Event status updated.");await load();};
 const insertVariable=(token:string)=>{if(!editing)return;setEditing({...editing,html_body:(editing.html_body??"")+token});};
 const reconcile=async()=>{setBusy(true);const result=await supabase.functions.invoke("email-admin-management",{body:{action:"reconcile"}});setBusy(false);if(result.error||!result.data?.success){setNotice(result.data?.error??"Webhook reconciliation did not complete.");return;}setNotice("Webhook reconciliation processed "+result.data.processed+" of "+result.data.claimed+" events; failed: "+result.data.failed+".");await load();};
 const sendEditingTemplateTest=async()=>{
  if(!editing?.id)return setNotice("Save this template as a draft before sending a test.");
  if(!testTo.trim())return setNotice("Enter a test recipient in Template Designer or Provider Settings.");
  if(testCredentialMode==="live"&&!window.confirm("This sends one real test email using the LIVE provider credential to "+testTo.trim()+". It does not enable live routing. Continue?"))return;
  setBusy(true);
  const result=await supabase.functions.invoke("email-admin-management",{body:{action:"test_send",to:testTo.trim(),eventKey:testEvent,credentialMode:testCredentialMode,templateId:editing.id}});
  setBusy(false);
  if(result.error||!result.data?.success){setNotice(result.data?.error??result.error?.message??"Template test email was not accepted.");return;}
  setNotice("Saved template test accepted using the "+testCredentialMode+" credential.");
 };
 const sendTest=async()=>{
  if(!testTo.trim())return setNotice("Enter a test recipient.");
  if(testCredentialMode==="live"&&!window.confirm("This sends one real test email using the LIVE provider credential to "+testTo.trim()+". It does not enable live routing. Continue?"))return;
  setBusy(true);
  const result=await supabase.functions.invoke("email-admin-management",{body:{action:"test_send",to:testTo.trim(),eventKey:testEvent,credentialMode:testCredentialMode}});
  setBusy(false);
  if(result.error||!result.data?.success){setNotice(result.data?.error??result.error?.message??"Test email was not accepted.");return;}
  setNotice("Test email accepted using the "+testCredentialMode+" credential through "+(result.data.provider??"the configured provider")+" for "+testEvent+".");
 };
 return <AdminLayout title="Email Management" description="DeGame-owned templates, branding, event routing, provider configuration and delivery observability.">
  <div className="space-y-5">
   <div className="flex flex-wrap gap-2 border-b pb-3">{tabs.map(item=><button key={item} onClick={()=>{setTab(item);setEditing(null)}} className={"rounded-lg px-3 py-2 text-sm "+(tab===item?"bg-primary text-primary-foreground":"border hover:bg-muted")}>{item}</button>)}<button className="ml-auto rounded-lg border px-3 py-2 text-sm" onClick={()=>void load()} disabled={busy}>Refresh</button></div>
   {notice&&<div role="status" className="rounded-lg border p-3 text-sm">{notice}</div>}
   {tab==="Email Templates"&&<section className="space-y-3">
    <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">DeGame template library</h2><p className="text-sm text-muted-foreground">Templates are stored and rendered by DeGame. Providers receive only the final message payload.</p></div><button className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground" onClick={startNew}>Create template</button></div>
    {editing?<div className="grid gap-4 rounded-xl border p-4 lg:grid-cols-2">
      <div className="space-y-3"><h3 className="font-semibold">{editing.id?"Edit template":"New template"}</h3>
       {([["name","Name"],["slug","Slug"],["subject","Subject"],["sender_display_name","Sender display name"],["sender_email","Sender email"],["reply_to","Reply-to"],["description","Description"]] as string[][]).map(([key,label])=><label key={key} className="block space-y-1 text-sm">{label}<input className="w-full rounded-md border bg-background p-2" value={editing[key]??""} onChange={e=>setEditing({...editing,[key]:e.target.value})}/></label>)}
       <label className="block space-y-1 text-sm">Category<select className="w-full rounded-md border bg-background p-2" value={editing.category} onChange={e=>setEditing({...editing,category:e.target.value})}>{["auth","transactional","creator","live_event","system","notification"].map(v=><option key={v}>{v}</option>)}</select></label>
       <label className="block space-y-1 text-sm">Variables schema (JSON)<textarea className="min-h-24 w-full rounded-md border bg-background p-2 font-mono text-xs" value={JSON.stringify(editing.variables_schema??{},null,2)} onChange={e=>{try{setEditing({...editing,variables_schema:JSON.parse(e.target.value)})}catch(error){setNotice(error instanceof Error ? "Invalid variables JSON: " + error.message : "Invalid variables JSON.");}}}/></label>
       <div className="flex flex-wrap gap-2">{["{{user_name}}","{{action_url}}","{{#if otp_code}}...{{/if}}","{{event_title}}","{{receipt_amount}}","{{currency}}"].map(v=><button type="button" key={v} className="rounded-full border px-2 py-1 text-xs" onClick={()=>insertVariable(v)}>{v}</button>)}</div>
      </div>
      <div className="space-y-3"><label className="block space-y-1 text-sm">HTML body<textarea className="min-h-64 w-full rounded-md border bg-background p-2 font-mono text-xs" value={editing.html_body??""} onChange={e=>setEditing({...editing,html_body:e.target.value})}/></label><label className="block space-y-1 text-sm">Plain-text body<textarea className="min-h-32 w-full rounded-md border bg-background p-2 font-mono text-xs" value={editing.text_body??""} onChange={e=>setEditing({...editing,text_body:e.target.value})}/></label></div>
      {editing.id&&<div className="rounded-lg border p-3 lg:col-span-2"><h4 className="mb-2 font-medium">Immutable published versions</h4>{versions.length?versions.map(v=><div key={v.id} className="flex items-center justify-between border-b py-2 text-sm"><span>Version {v.version} · {new Date(v.published_at).toLocaleString()}</span><button className="rounded border px-2 py-1" onClick={()=>setEditing({...editing,subject:v.subject,html_body:v.html_body,text_body:v.text_body,status:"draft"})}>Restore as draft</button></div>):<p className="text-xs text-muted-foreground">No published snapshots yet.</p>}</div>}
      <div className="flex gap-2 lg:col-span-2"><button className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground" disabled={busy} onClick={()=>void saveTemplate()}>Save draft</button><button className="rounded-lg border px-4 py-2 text-sm" onClick={()=>setPreview(!preview)}>Preview</button><button className="rounded-lg border px-4 py-2 text-sm" onClick={()=>void sendEditingTemplateTest()} disabled={busy||!editing.id||!testTo.trim()}>Send saved template test</button><button className="rounded-lg border px-4 py-2 text-sm" onClick={()=>setEditing(null)}>Close</button></div>
      {preview&&<div className="rounded-lg border p-4 lg:col-span-2"><div className="flex items-center justify-between"><p className="font-semibold">{editing.subject}</p><button className="rounded border px-2 py-1 text-xs" onClick={()=>setPreviewViewport(previewViewport==="desktop"?"mobile":"desktop")}>{previewViewport==="desktop"?"Mobile preview":"Desktop preview"}</button></div><div className="prose mt-3 mx-auto max-w-none" style={{maxWidth:previewViewport==="mobile"?390:"100%"}} dangerouslySetInnerHTML={{__html:(editing.html_body??"").replace(/{{\s*([\w.-]+)\s*}}/g,(_m:string,k:string)=>String(sample(editing.variables_schema)[k]??""))}}/></div>}
     </div>:<div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead><tr className="border-b bg-muted/40"><th className="p-3">Template</th><th className="p-3">Category</th><th className="p-3">Status / version</th><th className="p-3">Actions</th></tr></thead><tbody>{templates.map(row=><tr key={row.id} className="border-b last:border-0"><td className="p-3"><strong>{row.name}</strong><div className="text-xs text-muted-foreground">{row.slug}</div></td><td className="p-3">{row.category}</td><td className="p-3">{row.status} · v{row.version}</td><td className="p-3"><div className="flex flex-wrap gap-2"><button className="rounded border px-2 py-1" onClick={()=>void openEditor(row)}>Edit</button><button className="rounded border px-2 py-1" onClick={()=>void duplicate(row)}>Duplicate</button><button className="rounded border px-2 py-1" onClick={()=>void publish(row)} disabled={row.status==="archived"}>Publish</button><button className="rounded border px-2 py-1" onClick={()=>void archive(row)}>Archive</button></div></td></tr>)}</tbody></table></div>}
   </section>}
   {tab==="Template Designer"&&<><section className="grid gap-4 lg:grid-cols-2"><div className="space-y-3 rounded-xl border p-4"><h2 className="font-semibold">DeGame brand theme</h2>{theme?([["name","Theme name"],["logo_url","Logo URL"],["primary_color","Primary colour"],["secondary_color","Secondary colour"],["background_color","Background colour"],["surface_color","Surface colour"],["text_color","Text colour"],["button_radius","Button radius"],["font_family","Font family"]] as string[][]).map(([key,label])=><label key={key} className="block space-y-1 text-sm">{label}<input className="w-full rounded border bg-background p-2" value={theme[key]??""} onChange={e=>updateTheme({[key]:e.target.value})}/></label>):<p>No theme is available.</p>}<label className="block space-y-1 text-sm">Header HTML<textarea className="min-h-24 w-full rounded border bg-background p-2 font-mono text-xs" value={theme?.header_html??""} onChange={e=>updateTheme({header_html:e.target.value})}/></label><label className="block space-y-1 text-sm">Footer HTML<textarea className="min-h-24 w-full rounded border bg-background p-2 font-mono text-xs" value={theme?.footer_html??""} onChange={e=>updateTheme({footer_html:e.target.value})}/></label><button className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground" onClick={()=>void saveTheme()} disabled={!theme}>Save theme</button></div><div className="rounded-xl border p-4"><h3 className="mb-3 font-semibold">Live preview</h3><div style={{background:theme?.background_color,padding:20,fontFamily:theme?.font_family}}><div style={{background:theme?.secondary_color,color:"#fff",padding:20}}>DeGame</div><div style={{background:theme?.surface_color,color:theme?.text_color,padding:24}}><h1 style={{color:theme?.primary_color}}>Entertainment Without Boundaries.</h1><p>Create. Share. Discover. Experience. Earn.</p><button style={{background:theme?.primary_color,borderRadius:theme?.button_radius,padding:"10px 16px"}}>Discover DeGame</button></div></div><p className="mt-3 text-xs text-muted-foreground">Theme values are shared by transactional email templates assigned to this theme. Platform-wide visual settings remain managed in Brand Profiles.</p></div></section><section className="rounded-xl border p-4 space-y-3"><div><h3 className="font-semibold">Send a branded template test</h3><p className="text-xs text-muted-foreground">Sends the selected published event template with the saved brand theme and the selected Vault credential.</p></div><div className="flex flex-wrap gap-2"><select aria-label="Credential mode" className="rounded border bg-background p-2" value={testCredentialMode} onChange={e=>setTestCredentialMode(e.target.value as "test"|"live")}><option value="test">Test credential</option><option value="live">Live credential</option></select><input className="min-w-64 flex-1 rounded border bg-background p-2" type="email" placeholder="Test recipient email" value={testTo} onChange={e=>setTestTo(e.target.value)}/><select className="rounded border bg-background p-2" value={testEvent} onChange={e=>setTestEvent(e.target.value)}>{eventKeys.map(k=><option key={k}>{k}</option>)}</select><button className="rounded border px-3 py-2 text-sm" onClick={()=>void sendTest()} disabled={busy}>Send test email</button></div></section></>}
   {tab==="Template Assignment"&&<section className="space-y-3"><h2 className="font-semibold">Unified event registry</h2><p className="text-sm text-muted-foreground">Authentication and transactional messages resolve through the same event-to-template registry.</p>{eventKeys.map(key=>{const row=assignments.find(a=>a.event_key===key);return <div key={key} className="flex flex-wrap items-center gap-3 rounded-lg border p-3"><code className="min-w-52 text-sm">{key}</code><select className="min-w-48 flex-1 rounded border bg-background p-2 text-sm" value={row?.template_id??""} onChange={e=>void assign(key,e.target.value)}><option value="">Select template</option>{templates.filter(t=>t.status==="published").map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={row?.is_enabled??false} disabled={!row} onChange={()=>row&&void toggleAssignment(row)}/> Enabled</label></div>})}</section>}
   {tab==="Email Provider Settings"&&<section className="space-y-4"><p className="rounded-lg border p-3 text-sm">Providers transport rendered messages only. Template ownership, content and event assignment remain in DeGame. The existing provider control stores credentials in Vault and supports runtime switching.</p><ProviderRegistryPanel initialCapability="email"/><div className="rounded-xl border p-4"><h3 className="font-semibold">Sender identity and isolated test</h3><p className="my-2 text-sm text-muted-foreground">Preserve the verified mail.degametv.com sender while adding mail.degame.tv as a separately verified sender identity when DNS is ready. Live routing remains gated until all acceptance tests pass.</p><div className="flex flex-wrap gap-2"><select aria-label="Credential mode" className="rounded border bg-background p-2" value={testCredentialMode} onChange={e=>setTestCredentialMode(e.target.value as "test"|"live")}><option value="test">Test credential</option><option value="live">Live credential (one explicit test send)</option></select><input className="min-w-64 flex-1 rounded border bg-background p-2" type="email" placeholder="Test recipient email" value={testTo} onChange={e=>setTestTo(e.target.value)}/><select className="rounded border bg-background p-2" value={testEvent} onChange={e=>setTestEvent(e.target.value)}>{eventKeys.map(k=><option key={k}>{k}</option>)}</select><button className="rounded border px-3 py-2 text-sm" onClick={()=>void sendTest()} disabled={busy}>Send test email</button></div><p className="text-xs text-muted-foreground">Test credentials and live credentials are tested independently. A live-credential test sends one actual message to the entered test recipient but does not enable live routing.</p></div></section>}
   {tab==="Delivery Monitoring"&&<section className="space-y-3"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Outbound delivery history</h2><button className="rounded-lg border px-3 py-2 text-sm" onClick={()=>void reconcile()} disabled={busy}>Reconcile webhook statuses</button></div><div className="flex flex-wrap gap-2">{["all","queued","accepted","delivered","bounced","complained","failed","suppressed"].map(status=><button key={status} onClick={()=>setDeliveryFilter(status)} className={"rounded-full border px-3 py-1 text-xs "+(deliveryFilter===status?"bg-primary text-primary-foreground":"")}>{status}: {status==="all"?messages.length:messages.filter(m=>m.status===status).length}</button>)}</div><div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead><tr className="border-b bg-muted/40"><th className="p-3">Event / template</th><th className="p-3">Provider</th><th className="p-3">Message ID</th><th className="p-3">Status</th><th className="p-3">Subject / diagnostic</th><th className="p-3">Updated</th></tr></thead><tbody>{messages.filter(m=>deliveryFilter==="all"||m.status===deliveryFilter).map(m=><tr key={m.id} className="border-b"><td className="p-3"><div>{m.event_key??"direct"}</div><div className="text-xs text-muted-foreground">{m.template_slug??"—"}</div></td><td className="p-3">{m.provider_key??"pending"}</td><td className="p-3 font-mono text-xs">{m.provider_message_id??"—"}</td><td className="p-3">{m.status}</td><td className="p-3"><div>{m.rendered_subject??"—"}</div><div className="text-xs text-destructive">{m.error_code??""}</div></td><td className="p-3">{m.updated_at?new Date(m.updated_at).toLocaleString():"—"}</td></tr>)}</tbody></table></div></section>}
   {busy&&<p className="text-xs text-muted-foreground">Working…</p>}
  </div>
 </AdminLayout>;
}
