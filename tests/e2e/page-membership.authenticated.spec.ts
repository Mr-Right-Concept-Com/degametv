import { test, expect, type APIRequestContext } from "@playwright/test";
const url=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const anon=process.env.VITE_SUPABASE_ANON_KEY;
const owner=process.env.DEGAME_PAGE_OWNER_ACCESS_TOKEN;
const invitee=process.env.DEGAME_PAGE_INVITEE_ACCESS_TOKEN;
const pageId=process.env.DEGAME_PAGE_STAGING_ID;
const inviteeUserId=process.env.DEGAME_PAGE_INVITEE_USER_ID;
const ready=Boolean(url&&anon&&owner&&invitee&&pageId&&inviteeUserId);
const post=async(request:APIRequestContext,path:string,token:string,data:unknown)=>request.post(`${url}/functions/v1/${path}`,{headers:{apikey:anon!,Authorization:`Bearer ${token}`},data});

test.describe("Page membership and invitation lifecycle — staging",()=>{
 test.skip(!ready,"Requires isolated staging Page owner and invitee sessions; performs real membership changes.");
 test("invites, accepts, lists and revokes a Page member",async({request})=>{
  const created=await post(request,"page-invitations",owner!,{action:"create",pageId,inviteeUserId,role:"editor"});
  const createdText=await created.text();expect(created.ok(),createdText).toBeTruthy();
  const invitation=JSON.parse(createdText).result;expect(invitation.id).toBeTruthy();

  const accepted=await post(request,"page-invitations",invitee!,{action:"accept",invitationId:invitation.id});
  const acceptedText=await accepted.text();expect(accepted.ok(),acceptedText).toBeTruthy();
  expect(JSON.parse(acceptedText).result.role).toBe("editor");

  const team=await post(request,"page-invitations",owner!,{action:"team",pageId});
  const teamText=await team.text();expect(team.ok(),teamText).toBeTruthy();
  const members = JSON.parse(teamText).result.members as Array<{ user_id: string; role: string }>;
  expect(members.some((member)=>member.user_id===inviteeUserId&&member.role==="editor")).toBe(true);

  const revoke=await request.post(`${url}/rest/v1/rpc/manage_page_member`,{
   headers:{apikey:anon!,Authorization:`Bearer ${owner}`,"Content-Type":"application/json"},
   data:{p_page_id:pageId,p_member_user_id:inviteeUserId,p_action:"revoke",p_role:null},
  });
  const revokeText=await revoke.text();expect(revoke.ok(),revokeText).toBeTruthy();
  const role=await request.post(`${url}/rest/v1/rpc/has_active_page_role`,{
   headers:{apikey:anon!,Authorization:`Bearer ${invitee}`,"Content-Type":"application/json"},
   data:{p_page_id:pageId,p_roles:["owner","admin","editor"]},
  });
  expect(await role.json()).toBe(false);
 });
});