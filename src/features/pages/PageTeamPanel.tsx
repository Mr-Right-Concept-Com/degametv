import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type TeamMember={user_id:string;role:string;granted_at:string};
type Invitation={id:string;invitee_user_id:string;role:string;expires_at:string};
type TeamData={members:TeamMember[];invitations:Invitation[]};

export function PageTeamPanel({client,pageId}:{client:SupabaseClient;pageId:string}){
 const [team,setTeam]=useState<TeamData>({members:[],invitations:[]});
 const [inviteeUserId,setInviteeUserId]=useState("");
 const [role,setRole]=useState("editor");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const load=useCallback(async()=>{
  const {data,error}=await client.rpc("list_page_team",{p_page_id:pageId});
  if(error){setError(error.message);return;}
  setTeam({members:Array.isArray(data?.members)?data.members:[],invitations:Array.isArray(data?.invitations)?data.invitations:[]});
  setError(null);
 },[client,pageId]);
 useEffect(()=>{void load();},[load]);
 const run=async(fn:()=>PromiseLike<{error:unknown}>)=>{
  setBusy(true);setError(null);
  try{const result=await fn();if(result.error)throw result.error;await load();}
  catch(e){setError(e instanceof Error?e.message:"Page team operation failed.");}
  finally{setBusy(false);}
 };
 const invite=()=>run(()=>client.rpc("create_page_invitation",{p_page_id:pageId,p_invitee_user_id:inviteeUserId.trim(),p_role:role}));
 const revokeInvitation=(id:string)=>run(()=>client.rpc("revoke_page_invitation",{p_invitation_id:id}));
 const revokeMember=(userId:string)=>run(()=>client.rpc("manage_page_member",{p_page_id:pageId,p_member_user_id:userId,p_action:"revoke",p_role:null}));
 const changeRole=(userId:string,nextRole:string)=>run(()=>client.rpc("manage_page_member",{p_page_id:pageId,p_member_user_id:userId,p_action:"change_role",p_role:nextRole}));
 return <section aria-labelledby="page-team-title">
  <h2 id="page-team-title">Team and access</h2>
  <form onSubmit={e=>{e.preventDefault();void invite();}}>
   <label>Invitee user ID <input value={inviteeUserId} onChange={e=>setInviteeUserId(e.target.value)} required /></label>
   <label>Role <select value={role} onChange={e=>setRole(e.target.value)}><option value="admin">Admin</option><option value="editor">Editor</option><option value="moderator">Moderator</option><option value="analyst">Analyst</option><option value="finance">Finance</option></select></label>
   <button type="submit" disabled={busy||!inviteeUserId.trim()}>Send invitation</button>
  </form>
  {error&&<p role="alert">{error}</p>}
  <h3>Active members</h3>
  {team.members.length===0?<p>No active team members.</p>:<ul>{team.members.map(m=><li key={m.user_id}>
   <span>{m.user_id} — {m.role}</span>
   {m.role!=="owner"&&<><select aria-label={`Role for ${m.user_id}`} value={m.role} onChange={e=>void changeRole(m.user_id,e.target.value)}><option value="admin">Admin</option><option value="editor">Editor</option><option value="moderator">Moderator</option><option value="analyst">Analyst</option><option value="finance">Finance</option></select><button type="button" disabled={busy} onClick={()=>void revokeMember(m.user_id)}>Revoke</button></>}
  </li>)}</ul>}
  <h3>Pending invitations</h3>
  {team.invitations.length===0?<p>No pending invitations.</p>:<ul>{team.invitations.map(i=><li key={i.id}>{i.invitee_user_id} — {i.role} — expires {new Date(i.expires_at).toLocaleDateString()} <button type="button" disabled={busy} onClick={()=>void revokeInvitation(i.id)}>Revoke invitation</button></li>)}</ul>}
 </section>;
}

export function MyPageInvitations({client}:{client:SupabaseClient}){
 const [items,setItems]=useState<Array<{id:string;page_id:string;page_name:string;page_handle:string;role:string;expires_at:string}>>([]);
 const [error,setError]=useState<string|null>(null);
 const load=useCallback(async()=>{const {data,error}=await client.rpc("list_my_page_invitations");if(error){setError(error.message);return;}setItems(Array.isArray(data)?data:[]);},[client]);
 useEffect(()=>{void load();},[load]);
 const accept=async(id:string)=>{const {error}=await client.rpc("accept_page_invitation",{p_invitation_id:id});if(error)setError(error.message);else await load();};
 return <section><h2>Page invitations</h2>{error&&<p role="alert">{error}</p>}{items.length===0?<p>No pending invitations.</p>:<ul>{items.map(i=><li key={i.id}>{i.page_name} (@{i.page_handle}) — {i.role}<button type="button" onClick={()=>void accept(i.id)}>Accept</button></li>)}</ul>}</section>;
}