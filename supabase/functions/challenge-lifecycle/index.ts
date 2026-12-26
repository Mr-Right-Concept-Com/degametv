import { isChallengeLifecyclePreflightValid, isSubmissionOwnedByUser } from "../_shared/challenge-lifecycle-preflight.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error:"Method not allowed." });
  try {
  // Reject unauthenticated requests before loading application dependencies.
  // This keeps the security boundary deterministic even if an optional npm
  // dependency cannot be resolved in the Edge runtime.
  const url=Deno.env.get("SUPABASE_URL"), anon=Deno.env.get("SUPABASE_ANON_KEY"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), authorization=req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization?.startsWith("Bearer ")) return reply(401,{error:"Authentication required."});

  // Reject malformed envelopes and create payloads before importing optional
  // npm dependencies or making an Auth/Database request.
  const rawInput = await req.json().catch(() => null);
  if (!isChallengeLifecyclePreflightValid(rawInput)) return reply(400,{error:"Invalid challenge request."});

  // Load dependencies only after the request has crossed the basic transport
  // boundary. Import failures remain explicit 503s and are logged below.
  const [{ createClient }, { z }] = await Promise.all([
    import("npm:@supabase/supabase-js@2"),
    import("npm:zod@3"),
  ]);
const uuid = z.string().uuid();
const actions = z.discriminatedUnion("action", [
  z.object({ action:z.literal("list_mine") }).strict(),
  z.object({ action:z.literal("create"), title:z.string().trim().min(3).max(160), slug:z.string().regex(/^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$/), description:z.string().max(8000).default(""), rules:z.record(z.unknown()).default({}), challengeType:z.enum(["individual","team","open_submission","bracket","judged"]), visibility:z.enum(["public","unlisted","private"]).default("public"), pageId:uuid.optional(), startsAt:z.string().datetime().optional(), endsAt:z.string().datetime().optional(), judgingEndsAt:z.string().datetime().optional(), entryLimit:z.number().int().positive().optional(), currency:z.string().regex(/^[A-Z]{3}$/).optional() }).strict(),
  z.object({ action:z.literal("publish"), challengeId:uuid }).strict(),
  z.object({ action:z.literal("close"), challengeId:uuid }).strict(),
  z.object({ action:z.literal("start_judging"), challengeId:uuid }).strict(),
  z.object({ action:z.literal("enter"), challengeId:uuid, teamPageId:uuid.optional() }).strict(),
  z.object({ action:z.literal("submit"), challengeId:uuid, entryId:uuid, contentId:uuid.optional(), submissionUrl:z.string().url().max(2048).optional(), description:z.string().max(4000).default("") }).strict(),
  z.object({ action:z.literal("invite_judge"), challengeId:uuid, judgeUserId:uuid }).strict(),
  z.object({ action:z.literal("accept_judge"), challengeId:uuid }).strict(),
  z.object({ action:z.literal("score"), submissionId:uuid, score:z.number().min(0).max(1000000), rubric:z.record(z.unknown()).default({}), feedback:z.string().max(4000).default("") }).strict(),
  z.object({ action:z.literal("publish_results"), challengeId:uuid }).strict(),
  z.object({ action:z.literal("dispute"), challengeId:uuid, entryId:uuid, reason:z.string().trim().min(10).max(5000), evidence:z.array(z.unknown()).max(20).default([]) }).strict(),
  z.object({ action:z.literal("resolve_dispute"), disputeId:uuid, outcome:z.enum(["upheld","rejected"]), resolution:z.string().trim().min(10).max(4000) }).strict(),
  z.object({ action:z.literal("create_reward"), challengeId:uuid, entryId:uuid, rewardType:z.enum(["wallet_credit","loyalty_points","physical","digital","recognition"]), amountMinor:z.number().int().positive().optional(), currency:z.string().regex(/^[A-Z]{3}$/).optional(), points:z.number().int().positive().optional(), description:z.string().max(2000).default("") }).strict(),
  z.object({ action:z.literal("fulfill_reward"), challengeId:uuid, rewardId:uuid, fulfillmentReference:z.string().trim().max(240).optional(), fulfillmentNote:z.string().trim().max(2000).optional() }).strict(),
  z.object({ action:z.literal("reverse_reward"), challengeId:uuid, rewardId:uuid, reason:z.string().trim().min(10).max(2000), disposition:z.enum(["return_confirmed","delivery_cancelled","digital_access_revoked"]).optional(), operationalReference:z.string().trim().min(3).max(240).optional() }).strict()
]);

  const parsed=actions.safeParse(rawInput);
  if(!parsed.success) return reply(400,{error:"Invalid challenge request.",issues:parsed.error.flatten()});
  if(parsed.data.action==="submit"&&!parsed.data.contentId&&!parsed.data.submissionUrl) return reply(400,{error:"A submission URL or content ID is required."});
  const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await caller.auth.getUser();
  if(authError||!user) return reply(401,{error:"Your session is invalid."});
  const input=parsed.data, db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const audit=async(challengeId:string,entityType:string,entityId:string|null,action:string,eventData:Record<string,unknown>={})=>{
    const {error}=await db.from("challenge_audit_events").insert({challenge_id:challengeId,actor_user_id:user.id,entity_type:entityType,entity_id:entityId,action,event_data:eventData});
    if(error) throw error;
  };
  const challenge=async(id:string)=>{
    const {data,error}=await db.from("challenges").select("*").eq("id",id).maybeSingle();
    if(error) throw error;
    if(!data) return null;
    return data;
  };
  const isOrganizer=async(c:{organizer_user_id:string;page_id:string|null})=>{
    if(c.organizer_user_id===user.id) return true;
    if(!c.page_id) return false;
    const {data,error}=await caller.rpc("has_active_page_role",{p_page_id:c.page_id,p_roles:["owner","admin"]});
    if(error) throw error;
    return data===true;
  };
    if(input.action==="list_mine") {
      const {data,error}=await db.from("challenges").select("id,title,slug,status,challenge_type,starts_at,ends_at,created_at").eq("organizer_user_id",user.id).order("created_at",{ascending:false}).limit(50);
      if(error)throw error;
      return reply(200,{success:true,challenges:data??[]});
    }
    if(input.action==="create") {
      let pageId=null;
      if(input.pageId){
        const {data:page,error}=await db.from("pages").select("id,owner_user_id").eq("id",input.pageId).maybeSingle();
        if(error) throw error;
        if(!page) return reply(404,{error:"Page not found."});
        const {data:role,error:roleError}=await caller.rpc("has_active_page_role",{p_page_id:input.pageId,p_roles:["owner","admin"]});
        if(roleError) throw roleError;
        if(page.owner_user_id!==user.id&&role!==true) return reply(403,{error:"Page owner or administrator access is required."});
        pageId=input.pageId;
      }
      const {data,error}=await db.from("challenges").insert({organizer_user_id:user.id,page_id:pageId,title:input.title,slug:input.slug,description:input.description,rules:input.rules,challenge_type:input.challengeType,visibility:input.visibility,starts_at:input.startsAt??null,ends_at:input.endsAt??null,judging_ends_at:input.judgingEndsAt??null,entry_limit:input.entryLimit??null,currency:input.currency??null}).select("*").single();
      if(error) return reply(error.code==="23505"?409:400,{error:error.code==="23505"?"Challenge slug already exists.":"Challenge could not be created."});
      await audit(data.id,"challenge",data.id,"challenge.created");
      return reply(201,{success:true,challenge:data});
    }
    if(input.action==="publish"||input.action==="close"||input.action==="start_judging"||input.action==="enter"||input.action==="submit"||input.action==="invite_judge"||input.action==="accept_judge"||input.action==="publish_results"||input.action==="dispute"||input.action==="create_reward"||input.action==="fulfill_reward"||input.action==="reverse_reward") {
      const id=input.challengeId;
      const c=await challenge(id);
      if(!c) return reply(404,{error:"Challenge not found."});
      const organizer=await isOrganizer(c);
      if(input.action==="publish"){
        if(!organizer) return reply(403,{error:"Organizer permission required."});
        if(c.status!=="draft") return reply(409,{error:"Only a draft challenge can be published."});
        const {data,error}=await db.from("challenges").update({status:"open",updated_at:new Date().toISOString()}).eq("id",id).eq("status","draft").select("*").single();
        if(error) throw error; await audit(id,"challenge",id,"challenge.published"); return reply(200,{success:true,challenge:data});
      }
      if(input.action==="close"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        if(c.status!=="open")return reply(409,{error:"Only an open challenge can be closed."});
        const now=new Date().toISOString();
        const {data,error}=await db.from("challenges").update({status:"closed",updated_at:now}).eq("id",id).eq("status","open").select("*").maybeSingle();
        if(error)throw error;if(!data)return reply(409,{error:"Challenge state changed; reload and retry."});
        await audit(id,"challenge",id,"challenge.closed");
        return reply(200,{success:true,challenge:data});
      }
      if(input.action==="start_judging"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        if(c.status!=="closed")return reply(409,{error:"Only a closed challenge can enter judging."});
        const now=new Date().toISOString();
        const {data,error}=await db.from("challenges").update({status:"judging",updated_at:now}).eq("id",id).eq("status","closed").select("*").maybeSingle();
        if(error)throw error;if(!data)return reply(409,{error:"Challenge state changed; reload and retry."});
        await audit(id,"challenge",id,"challenge.judging_started");
        return reply(200,{success:true,challenge:data});
      }
      if(input.action==="enter"){
        if(c.status!=="open"||(c.starts_at&&Date.parse(c.starts_at)>Date.now())||(c.ends_at&&Date.parse(c.ends_at)<=Date.now())) return reply(409,{error:"Challenge is not accepting entries."});
        if(c.entry_limit){const {count,error}=await db.from("challenge_entries").select("id",{count:"exact",head:true}).eq("challenge_id",id).eq("status","entered");if(error)throw error;if((count??0)>=c.entry_limit)return reply(409,{error:"Challenge entry limit reached."});}
        if(input.teamPageId){const {data:role,error}=await caller.rpc("has_active_page_role",{p_page_id:input.teamPageId,p_roles:["owner","admin","editor"]});if(error)throw error;if(role!==true)return reply(403,{error:"Active team Page membership required."});}
        const {data,error}=await db.from("challenge_entries").insert({challenge_id:id,entrant_user_id:user.id,team_page_id:input.teamPageId??null}).select("*").single();
        if(error)return reply(error.code==="23505"?409:400,{error:"Challenge entry could not be created."});
        await audit(id,"entry",data.id,"entry.created");return reply(201,{success:true,entry:data});
      }
      if(input.action==="submit"){
        const {data:entry,error:entryError}=await db.from("challenge_entries").select("*").eq("id",input.entryId).eq("challenge_id",id).maybeSingle();
        if(entryError)throw entryError;if(!entry||entry.entrant_user_id!==user.id||entry.status!=="entered")return reply(403,{error:"An active entry owned by you is required."});
        if(c.status!=="open"||(c.ends_at&&Date.parse(c.ends_at)<=Date.now()))return reply(409,{error:"Submission window is closed."});
        const {data,error}=await db.from("challenge_submissions").insert({entry_id:entry.id,challenge_id:id,submitter_user_id:user.id,content_id:input.contentId??null,submission_url:input.submissionUrl??null,description:input.description}).select("*").single();
        if(error)return reply(400,{error:"Submission could not be saved."});
        await db.from("challenge_entries").update({status:"submitted",updated_at:new Date().toISOString()}).eq("id",entry.id);
        await audit(id,"submission",data.id,"submission.created");return reply(201,{success:true,submission:data});
      }
      if(input.action==="invite_judge"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        const {data,error}=await db.from("challenge_judges").insert({challenge_id:id,judge_user_id:input.judgeUserId,invited_by:user.id}).select("*").single();
        if(error)return reply(error.code==="23505"?409:400,{error:"Judge invitation could not be created."});
        await audit(id,"judge",data.id,"judge.invited");return reply(201,{success:true,invitation:data});
      }
      if(input.action==="accept_judge"){
        const {data,error}=await db.from("challenge_judges").update({status:"accepted"}).eq("challenge_id",id).eq("judge_user_id",user.id).eq("status","invited").select("*").maybeSingle();
        if(error)throw error;if(!data)return reply(409,{error:"No pending judge invitation exists."});
        await audit(id,"judge",data.id,"judge.accepted");return reply(200,{success:true,judge:data});
      }
      if(input.action==="publish_results"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        if(c.status!=="judging"&&c.status!=="closed")return reply(409,{error:"Challenge must be closed or judging before results can publish."});
        const {data,error}=await db.rpc("publish_challenge_results",{p_challenge_id:id});
        if(error){
          const status=error.code==="P0002"?404:error.code==="22023"?409:error.code==="42501"?403:503;
          return reply(status,{error:"Challenge results could not be published.",code:error.code??"RESULT_PUBLICATION_FAILED"});
        }
        const result=data&&typeof data==="object"&&!Array.isArray(data)?data as Record<string,unknown>:{};
        const results=Array.isArray(result.results)?result.results:[];
        if(result.already_published!==true)await audit(id,"results",null,"results.published",{count:results.length});
        return reply(200,{success:true,alreadyPublished:result.already_published===true,results});
      }
      if(input.action==="dispute"){
        const {data:entry,error:entryError}=await db.from("challenge_entries").select("id,entrant_user_id").eq("id",input.entryId).eq("challenge_id",id).maybeSingle();
        if(entryError)throw entryError;if(!entry||(entry.entrant_user_id!==user.id&&!organizer))return reply(403,{error:"Only the entrant or organizer may dispute this entry."});
        const {data,error}=await db.from("challenge_disputes").insert({challenge_id:id,entry_id:input.entryId,raised_by:user.id,reason:input.reason,evidence:input.evidence}).select("*").single();
        if(error)throw error;await audit(id,"dispute",data.id,"dispute.opened");return reply(201,{success:true,dispute:data});
      }
      if(input.action==="fulfill_reward"||input.action==="reverse_reward"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        const {data:reward,error:rewardError}=await db.from("challenge_rewards").select("id,reward_type,status,challenge_id").eq("id",input.rewardId).eq("challenge_id",id).maybeSingle();
        if(rewardError)throw rewardError;if(!reward)return reply(404,{error:"Challenge reward not found."});
        let data:unknown,error: {code?:string}|null=null;
        if(input.action==="fulfill_reward"){
          const result=reward.reward_type==="wallet_credit"
            ? await db.rpc("fulfill_challenge_wallet_reward",{p_reward_id:input.rewardId})
            : await db.rpc("fulfill_challenge_non_wallet_reward",{
                p_reward_id:input.rewardId,p_fulfilled_by:user.id,
                p_fulfillment_reference:input.fulfillmentReference??null,p_fulfillment_note:input.fulfillmentNote??null
              });
          data=result.data;error=result.error;
        }else{
          const result=reward.reward_type==="wallet_credit"
            ? await db.rpc("reverse_challenge_wallet_reward",{p_reward_id:input.rewardId,p_reason:input.reason})
            : reward.reward_type==="loyalty_points"
              ? await db.rpc("reverse_challenge_loyalty_reward",{p_reward_id:input.rewardId,p_reason:input.reason})
              : await db.rpc("reverse_challenge_non_wallet_reward",{
                  p_reward_id:input.rewardId,p_actor_id:user.id,
                  p_disposition:input.disposition??null,p_reference:input.operationalReference??null,p_reason:input.reason
                });
          data=result.data;error=result.error;
        }
        if(error){
          const status=error.code==="P0002"?404:error.code==="22023"?409:error.code==="42501"?403:503;
          return reply(status,{error:"Reward operation was not completed.",code:error.code??"REWARD_OPERATION_ERROR"});
        }
        if(reward.reward_type==="wallet_credit" || reward.reward_type==="loyalty_points") {
          await audit(id,"reward",input.rewardId,input.action==="fulfill_reward"?"reward.wallet_fulfilled":"reward.wallet_reversed",{result:data});
        }
        return reply(200,{success:true,rewardResult:data});
      }
      if(input.action==="create_reward"){
        if(!organizer)return reply(403,{error:"Organizer permission required."});
        if(input.rewardType==="wallet_credit"&&(!input.amountMinor||!input.currency))return reply(400,{error:"Wallet rewards require a positive amount and currency."});
        if(input.rewardType==="loyalty_points"&&!input.points)return reply(400,{error:"Points rewards require a positive point amount."});
        if(c.status!=="published")return reply(409,{error:"Rewards can only be created after results are published."});
        const {data:entry,error:entryError}=await db.from("challenge_entries").select("id,challenge_results!inner(id)").eq("id",input.entryId).eq("challenge_id",id).maybeSingle();if(entryError)throw entryError;if(!entry)return reply(404,{error:"A result-published challenge entry is required."});
        const {data,error}=await db.from("challenge_rewards").insert({challenge_id:id,entry_id:input.entryId,reward_type:input.rewardType,amount_minor:input.amountMinor??null,currency:input.currency??null,points:input.points??null,description:input.description,status:"pending"}).select("*").single();
        if(error)throw error;await audit(id,"reward",data.id,"reward.created",{rewardType:input.rewardType});return reply(201,{success:true,reward:data,fulfillment:"pending"});
      }
    }
    if(input.action==="score"){
      const {data:submission,error}=await db.from("challenge_submissions").select("id,challenge_id,challenge_entries!inner(entrant_user_id)").eq("id",input.submissionId).maybeSingle();if(error)throw error;if(!submission)return reply(404,{error:"Submission not found."});
      const c=await challenge(submission.challenge_id);if(!c)return reply(404,{error:"Challenge not found."});
      const {data:judge,error:judgeError}=await db.from("challenge_judges").select("id").eq("challenge_id",c.id).eq("judge_user_id",user.id).eq("status","accepted").maybeSingle();if(judgeError)throw judgeError;
      if(isSubmissionOwnedByUser(submission.challenge_entries,user.id))return reply(403,{error:"Entrants cannot score their own submission."});
      if(!judge&&!await isOrganizer(c))return reply(403,{error:"Accepted judge or organizer permission required."});
      if(c.status!=="judging")return reply(409,{error:"Challenge is not in judging state."});
      const {data,error:upsertError}=await db.from("challenge_scores").upsert({submission_id:input.submissionId,judge_user_id:user.id,score:input.score,rubric:input.rubric,feedback:input.feedback},{onConflict:"submission_id,judge_user_id"}).select("*").single();
      if(upsertError)throw upsertError;await audit(c.id,"score",data.id,"submission.scored",{score:input.score});return reply(200,{success:true,score:data});
    }
    if(input.action==="resolve_dispute"){
      const {data:dispute,error}=await db.from("challenge_disputes").select("*").eq("id",input.disputeId).maybeSingle();if(error)throw error;if(!dispute)return reply(404,{error:"Dispute not found."});
      const c=await challenge(dispute.challenge_id);if(!c||!await isOrganizer(c))return reply(403,{error:"Organizer permission required."});
      if(dispute.status!=="open"&&dispute.status!=="investigating")return reply(409,{error:"Dispute is already resolved."});
      const {data,error:updateError}=await db.from("challenge_disputes").update({status:input.outcome,resolution:input.resolution,resolved_by:user.id,resolved_at:new Date().toISOString()}).eq("id",dispute.id).select("*").single();if(updateError)throw updateError;
      await audit(c.id,"dispute",data.id,"dispute.resolved",{outcome:input.outcome});return reply(200,{success:true,dispute:data});
    }
    return reply(501,{error:"Action is not implemented."});
  } catch(error) {
    console.error("challenge-lifecycle failure",error);
    return reply(503,{error:"Challenge operation could not be completed. Retry safely; no success is assumed."});
  }
});
