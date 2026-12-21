import type { SupabaseClient } from "@supabase/supabase-js";

export type PageFollowIdentity = {
  pageId: string;
  followerUserId: string;
};

async function readFollow(
  client: SupabaseClient,
  identity: PageFollowIdentity,
): Promise<boolean> {
  const { data, error } = await client
    .from("follows")
    .select("id")
    .eq("page_id", identity.pageId)
    .eq("follower_user_id", identity.followerUserId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

/** Reads the canonical Page follow edge; RLS remains the authority for ownership. */
export function getPageFollowState(
  client: SupabaseClient,
  identity: PageFollowIdentity,
): Promise<boolean> {
  return readFollow(client, identity);
}

/** Creates a follow edge idempotently, including concurrent double-submit races. */
export async function followPage(
  client: SupabaseClient,
  identity: PageFollowIdentity,
): Promise<boolean> {
  const { error } = await client.from("follows").insert({
    page_id: identity.pageId,
    follower_user_id: identity.followerUserId,
  });

  if (!error) return true;

  // The canonical partial unique index is the concurrency guard. A duplicate
  // means another request already created the desired state; verify by read-back.
  if (error.code === "23505") {
    const following = await readFollow(client, identity);
    if (following) return true;
  }

  throw error;
}

/** Removes only the caller's canonical follow edge and confirms the result. */
export async function unfollowPage(
  client: SupabaseClient,
  identity: PageFollowIdentity,
): Promise<boolean> {
  const { error } = await client
    .from("follows")
    .delete()
    .eq("page_id", identity.pageId)
    .eq("follower_user_id", identity.followerUserId);

  if (error) throw error;

  const following = await readFollow(client, identity);
  if (following) throw new Error("Page follow removal could not be confirmed.");
  return false;
}
