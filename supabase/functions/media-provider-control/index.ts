import { createClient } from "npm:@supabase/supabase-js@2";
import type { TypedSupabaseClient } from "../_shared/supabase.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { z } from "npm:zod@3";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";
import { buildStopLiveStreamLookup } from "../_shared/live-stream-stop-lookup.ts";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("create_upload"),fileName:z.string().trim().min(1).max(240),contentType:z.string().min(1).max(120),sizeBytes:z.number().int().positive().max(20*1024*1024*1024),contentId:z.string().uuid().optional()}),
 z.object({action:z.literal("create_live"),screeningId:z.string().uuid(),title:z.string().trim().min(2).max(180),description:z.string().max(2000).optional(),scheduledStart:z.string().datetime({offset:true}).optional(),recordingEnabled:z.boolean().default(true),idempotencyKey:z.string().uuid()}),
 z.object({action:z.literal("stop_live"),streamId:z.string().uuid().optional(),screeningId:z.string().uuid().optional()}).refine(value=>Boolean(value.streamId)!==Boolean(value.screeningId),{message:"Provide exactly one streamId or screeningId."}),
]);
async function featureEnabled(db: TypedSupabaseClient, key: string, subject: string): Promise<boolean> {
 const {data:flag,error}=await db.from("platform_feature_controls").selec¶»§q«^