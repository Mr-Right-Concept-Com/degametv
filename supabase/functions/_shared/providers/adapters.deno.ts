/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. Not executed in this source batch. */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import { ProviderAdapterError } from "./runtime.ts";
import { getFxQuote } from "./fx.ts";
import { executeCdnOperation } from "./cdn.ts";
import { requestDrmLicense } from "./drm.ts";
import { sendSms } from "./sms.ts";
import { sendPush } from "./push.ts";
import { locateIp } from "./geolocation.ts";
import { ingestAnalyticsEvent } from "./analytics.ts";

const config=(overrides:Partial<ServiceProviderRuntimeConfig>={}):ServiceProviderRuntimeConfig=>({
 id:"test",capability:"fx_rates",provider_key:"configurable",enabled:true,is_live:false,priority:1,
 health_status:"healthy",base_url:"https://provider.invalid",endpoints:{
  quote:{path:"/quote",method:"POST",auth_header:"Authorization",auth_scheme:"Bearer"},
  purge:{path:"/purge",method:"POST",auth_header:"Authorization"},
  signed_url:{path:"/signed",method:"POST",auth_header:"Authorization"},
  license:{path:"/license",method:"POST",auth_header:"Authorization"},
  send:{path:"/send",method:"POST",auth_header:"Authorization"},
  lookup:{path:"/lookup",method:"POST",auth_header:"Authorization"},
  ingest:{path:"/ingest",method:"POST",auth_header:"Authorization"},
 },settings:{response_fields:{base:"base",quote:"quote",rate:"rate",purge_id:"id",url:"url",license_token:"token",message_id:"id",status:"status",country_code:"country",accepted:"accepted"},idempo¶»§q«^