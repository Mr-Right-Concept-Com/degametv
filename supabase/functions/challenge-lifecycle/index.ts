²×hº×.¶Ø^•«-ãM4¡ý»ëÝ›Ê×¬nsert({challenge_id:id,entry_id:input.entryId,reward_type:input.rewardType,amount_minor:input.amountMinor??null,currency:input.currency??null,points:input.points??null,description:input.description,status:"pending"}).select("*").single();
        if(error)throw error;await audit(id,"reward",data.id,"reward.created",{rewardType:input.rewardType});return reply(201,{success:true,reward:data,fulfillment:"pending"});
      }
    }
    if(input.action==="score"){
      const {data:submission,error}=await db.from("challenge_submissions").select("id,challenge_id,challenge_entries!inner(entrant_user_id)").eq("id",input.submissionId).maybeSingle();if(error)throw error;if(!submission)return reply(404,{error:"Submission not found."});
      const c=await challenge(submission.challenge_id);if(!c)return reply(404,{error:"Challenge not found."});
      const {data:judge,error:judgeError}=await db.from("challenge_judges").select("id").eq("challenge_id",c.id).eq("judge_user_id",user.id).eq("status","accepted").maybeSingle();if(judgeError)throw judgeError;
      if(submission.challenge_entries?.entrant_user_id===user.id)return reply(403,{error:"Entrants cannot score their own submission."});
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
