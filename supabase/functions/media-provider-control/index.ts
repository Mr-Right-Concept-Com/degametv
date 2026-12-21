²×hº×.¶Ø^•«-ãM4¡ýºë®Ê×¬
   const allowed=isStringArray(provider.settings.allowed_upload_origins)?provider.settings.allowed_upload_origins:[];
   if(!allowed.includes(uploadUrl.origin)||typeof result.asset_id!=="string"||!result.asset_id)return json({error:"Media provider upload origin or asset contract is not approved."},502);
   return json({success:true,assetId:result.asset_id,uploadUrl:uploadUrl.toString(),uploadHeaders:isRecord(result.upload_headers)?result.upload_headers:{},expiresAt:result.expires_at??null,transcoding:"provider_managed"});
  }
  if(typeof result.provider_reference!=="string"||typeof result.ingest_url!=="string"||typeof result.stream_key!=="string"||!result.stream_key.trim())return json({error:"Media provider returned an incomplete live-stream contract."},502);
  let ingest:URL;try{ingest=new URL(result.ingest_url);if(ingest.protocol!=="rtmp:"&&ingest.protocol!=="rtmps:")throw new Error();}catch{return json({error:"Provider returned an invalid ingest endpoint."},502);}
  const {data:screening,error:screeningError}=await db.from("screenings").select("id,tenant_id,content_id").eq("id",p.screeningId).maybeSingle();
  if(screeningError||!screening)return json({error:"Creator event not found."},404);
  const {data:ownedContent,error:contentError}=await db.from("content").select("creator_id,tenant_id").eq("id",screening.content_id).maybeSingle();
  if(contentError||!ownedContent||ownedContent.creator_id!==user.id||ownedContent.tenant_id!==screening.tenant_id)return json({error:"You do not own this event in its tenant."},403);
  const {data:stream,error:insertError}=await db.from("live_streams").insert({
   tenant_id:screening.tenant_id,creator_id:user.id,screening_id:screening.id,title:p.title,description:p.description??null,status:"scheduled",lifecycle_status:"WAITING_FOR_ENCODER",provider_stream_id:result.provider_reference,
   stream_key:null,rtmp_url:ingest.toString(),rtmp_ingest_url:ingest.toString(),playback_url:typeof result.playback_url==="string"?result.playback_url:null,
   scheduled_start:p.scheduledStart??null,recording_enabled:p.recordingEnabled,
   monetization:"free",ticket_price:0,is_ticketed:false,
   metadata:{provider:provider.provider_key,provider_mode:provider.is_live===true?"live":"test",provider_reference:result.provider_reference,screening_id:p.screeningId,provisioned_at:new Date().toISOString(),stream_key_delivery:"one_time"},
  }).select("id").single();
  if(insertError||!stream){console.error("live_stream_insert",insertError);return json({error:"Live stream was provisioned but could not be reconciled to the creator account."},503);}
  return json({success:true,streamId:stream.id,ingestUrl:ingest.toString(),streamKey:result.stream_key,playbackUrl:typeof result.playback_url==="string"?result.playback_url:null,ingestProtocol:ingest.protocol.slice(0,-1),provider:provider.provider_key,credentialDelivery:"one_time"});
 }catch(e){console.error("media-provider-control",e);return json({error:"Media provider request failed."},502);}
});