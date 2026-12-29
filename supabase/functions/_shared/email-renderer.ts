import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
type JsonRecord = Record<string, unknown>;
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
export const htmlToPlainText=(html:string)=>html.replace(/<\/(p|div|h[1-6]|tr|li)>/gi,"\n").replace(/<br\s*\/?\s*>/gi,"\n").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/[ \t]+/g," ").replace(/\n\s+/g,"\n").trim();
function readTemplatePath(source: JsonRecord, path: string): unknown {
 return path.split(".").reduce<unknown>((current, segment) => {
  if (current && typeof current === "object" && !Array.isArray(current)) {
   return (current as JsonRecord)[segment];
  }
  return undefined;
 }, source);
}
export function renderEmailTemplateString(source:string,vars:JsonRecord){
 const withConditionals=source.replace(
  /{{#if\s+([a-zA-Z0-9_.-]+)}}([\s\S]*?){{\/if}}/g,
  (_match: string, key: string, body: string) => {
   const value=readTemplatePath(vars,key);
   return value!==undefined&&value!==null&&value!==false&&value!==""?body:"";
  },
 );
 return withConditionals.replace(
  /{{\s*([a-zA-Z0-9_.-]+)\s*}}/g,
  (_match: string, key: string) => {
   const value=readTemplatePath(vars,key);
   return value===undefined||value===null?"":escapeHtml(typeof value==="string"?value:String(value));
  },
 );
}
async function renderTemplateRecord(client:SupabaseClient,template:Record<string,unknown>,variables:JsonRecord){
 const themeId=typeof template.theme_id==="string"?template.theme_id:null;
 let theme:JsonRecord={};
 if(themeId){const {data}=await client.from("email_brand_themes").select("logo_url,primary_color,secondary_color,background_color,surface_color,text_color,button_radius,font_family,header_html,footer_html").eq("id",themeId).maybeSingle();theme=data??{};}
 const vars={...variables,brand_logo_url:theme.logo_url??"",brand_primary_color:theme.primary_color??"#FFB400",brand_secondary_color:theme.secondary_color??"#171717",support_url:typeof variables.support_url==="string"?variables.support_url:"https://degame.tv/support"};
 const htmlSource=typeof template.html_body==="string"?template.html_body:"";
 const textSource=typeof template.text_body==="string"?template.text_body:"";
 const subjectSource=typeof template.subject==="string"?template.subject:"";
 const body=renderEmailTemplateString(htmlSource,vars);
 const header=typeof theme.header_html==="string"?renderEmailTemplateString(theme.header_html,vars):"";
 const footer=typeof theme.footer_html==="string"?renderEmailTemplateString(theme.footer_html,vars):"";
 const font=typeof theme.font_family==="string"?theme.font_family:"Poppins,Arial,Helvetica,sans-serif";
 const background=typeof theme.background_color==="string"?theme.background_color:"#080808";
 const surface=typeof theme.surface_color==="string"?theme.surface_color:"#171717";
 const color=typeof theme.text_color==="string"?theme.text_color:"#FFFFFF";
 const applyThemeColors=(markup:string)=>markup.replace(/#e8b84a/gi,escapeHtml(typeof theme.primary_color==="string"?theme.primary_color:"#FFB400")).replace(/#ffb400/gi,escapeHtml(typeof theme.primary_color==="string"?theme.primary_color:"#FFB400")).replace(/#101820/gi,escapeHtml(typeof theme.secondary_color==="string"?theme.secondary_color:"#171717")).replace(/#f4f5f7/gi,escapeHtml(background)).replace(/#080808/gi,escapeHtml(background)).replace(/#ffffff/gi,escapeHtml(surface)).replace(/#17191c/gi,escapeHtml(color));
 const themedBody=applyThemeColors(body);
 const themedHeader=applyThemeColors(header);
 const themedFooter=applyThemeColors(footer);
 const hasOwnedLayout=themedBody.trimStart().startsWith('<table role="presentation" width="100%"');
 const html=hasOwnedLayout?themedBody:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:'+escapeHtml(background)+';font-family:'+escapeHtml(font)+';color:'+escapeHtml(color)+'"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:'+escapeHtml(background)+'"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:'+escapeHtml(surface)+'"><tr><td>'+themedHeader+'<main style="padding:32px">'+themedBody+'</main>'+themedFooter+'</td></tr></table></td></tr></table></body></html>';
 const textBody=textSource?renderEmailTemplateString(textSource,vars):htmlToPlainText(body);
 return {subject:renderEmailTemplateString(subjectSource,vars),html,text:textBody,senderDisplayName:typeof template.sender_display_name==="string"?template.sender_display_name:null,senderEmail:typeof template.sender_email==="string"?template.sender_email:null,replyTo:typeof template.reply_to==="string"?template.reply_to:null,templateId:String(template.id),templateSlug:String(template.slug)};
}
export async function renderEmailTemplateById(client:SupabaseClient,templateId:string,variables:JsonRecord,allowDraft=false){
 const query=client.from("email_templates").select("id,slug,name,subject,sender_display_name,sender_email,reply_to,html_body,text_body,status,theme_id").eq("id",templateId);
 const {data:template,error}=allowDraft?await query.in("status",["draft","published"]).maybeSingle():await query.eq("status","published").maybeSingle();
 if(error||!template)throw new Error("email_template_not_published");
 return await renderTemplateRecord(client,template as Record<string,unknown>,variables);
}
export async function renderEmailTemplate(client:SupabaseClient,eventKey:string,variables:JsonRecord){
 const {data:assignment,error:assignmentError}=await client.from("email_event_assignments").select("is_enabled,template_id").eq("event_key",eventKey).maybeSingle();
 if(assignmentError||!assignment||!assignment.is_enabled)throw new Error("email_event_not_configured");
 return await renderEmailTemplateById(client,assignment.template_id,variables,false);
}
