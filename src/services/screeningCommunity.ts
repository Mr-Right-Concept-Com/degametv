import { supabase } from '@/integrations/supabase/client';

export type ScreeningChatMessage = {
  id: string; screening_id: string; user_id: string; body: string;
  is_pinned: boolean; is_hidden: boolean; created_at: string;
  profiles?: { full_name?: string | null; username?: string | null } | null;
};
export type ScreeningPoll = {
  id: string; screening_id: string; question: string; is_active: boolean; closes_at: string | null;
  screening_poll_options: Array<{ id: string; label: string; position: number }>;
  screening_poll_votes: Array<{ option_id: string; user_id: string }>;
};
export type ScreeningSeat = {
  id: string; screening_id: string; section: string | null; row_label: string | null;
  seat_label: string; price_tier: string | null; is_enabled: boolean;
};
export type SeatReservation = {
  id: string; seat_id: string; status: string; hold_expires_at: string | null;
  user_id: string | null;
};


export async function loadScreeningCommunity(screeningId: string) {
  const [messages, polls, seats, reservations] = await Promise.all([
    supabase.from('screening_chat_messages').select('id,screening_id,user_id,body,is_pinned,is_hidden,created_at').eq('screening_id', screeningId).eq('is_hidden', false).order('is_pinned', { ascending: false }).order('created_at', { ascending: true }).limit(100),
    supabase.from('screening_polls').select('id,screening_id,question,is_active,closes_at,screening_poll_options(id,label,position),screening_poll_votes(option_id,user_id)').eq('screening_id', screeningId).order('created_at', { ascending: false }).limit(20),
    supabase.from('screening_seats').select('id,screening_id,section,row_label,seat_label,price_tier,is_enabled').eq('screening_id', screeningId).eq('is_enabled', true).order('section').order('row_label').order('seat_label').limit(500),
    supabase.from('screening_seat_reservations').select('id,seat_id,status,hold_expires_at,user_id').eq('screening_id', screeningId).in('status', ['held','confirmed']).limit(500),
  ]);
  const firstError = messages.error || polls.error || seats.error || reservations.error;
  if (firstError) throw new Error(firstError.message);
  return {
    messages: (messages.data ?? []) as ScreeningChatMessage[],
    polls: (polls.data ?? []) as ScreeningPoll[],
    seats: (seats.data ?? []) as ScreeningSeat[],
    reservations: (reservations.data ?? []) as SeatReservation[],
  };
}

export async function sendScreeningMessage(screeningId: string, userId: string, body: string) {
  const clean = body.trim();
  if (!clean || clean.length > 2000) throw new Error('Message must be between 1 and 2,000 characters.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error('Your sign-in could not be verified. Refresh your session and try again.');
  if (!user) throw new Error('Sign in to post in the live chat.');
  if (user.id !== userId) throw new Error('The signed-in account does not match the chat session. Refresh and try again.');
  const { error } = await supabase.from('screening_chat_messages').insert({ screening_id: screeningId, user_id: user.id, body: clean });
  if (error) throw new Error('Your message was not posted. Check your access and try again.');
}

export async function moderateScreeningMessage(messageId: string, changes: { is_pinned?: boolean; is_hidden?: boolean }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in is required.');
  const { error } = await supabase.from('screening_chat_messages').update({ ...changes, moderated_by: user.id, moderated_at: new Date().toISOString() }).eq('id', messageId);
  if (error) throw new Error('Moderation was denied or could not be saved. Only an authorized room moderator can change messages.');
}

export async function createScreeningPoll(screeningId: string, userId: string, question: string, labels: string[]) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error('Your sign-in could not be verified. Refresh your session and try again.');
  if (!user) throw new Error('Sign in is required to publish a poll.');
  if (user.id !== userId) throw new Error('The signed-in account does not match the poll session. Refresh and try again.');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(screeningId)) {
    throw new Error('A valid screening is required to publish a poll.');
  }

  const cleanQuestion = question.trim();
  const options = labels.map(label => label.trim()).filter(Boolean);
  if (!cleanQuestion || cleanQuestion.length > 500 || options.length < 2 || options.length > 8 ||
      options.some(label => label.length > 120) || new Set(options.map(label => label.toLocaleLowerCase())).size !== options.length) {
    throw new Error('Add a question (up to 500 characters) and two to eight unique options (up to 120 characters each).');
  }

  const { data: poll, error } = await supabase.from('screening_polls')
    .insert({ screening_id: screeningId, created_by: user.id, question: cleanQuestion, is_active: true })
    .select('id').single();
  if (error || !poll) throw new Error('Poll could not be created. Verify host permissions and try again.');

  const { error: optionError } = await supabase.from('screening_poll_options')
    .insert(options.map((label, position) => ({ poll_id: poll.id, label, position })));
  if (optionError) {
    // Avoid leaving a visible poll with no complete option set if the second write fails.
    const { error: deactivateError } = await supabase.from('screening_polls')
      .update({ is_active: false }).eq('id', poll.id);
    if (deactivateError) {
      console.error('screening_poll_compensation_failed', { pollId: poll.id, optionError, deactivateError });
      throw new Error('Poll options could not be saved and the incomplete poll could not be deactivated. Contact support.');
    }
    throw new Error('Poll options could not be saved. The incomplete poll was deactivated; try again.');
  }
}

export async function voteScreeningPoll(pollId: string, optionId: string) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error('Your sign-in could not be verified. Refresh your session and try again.');
  if (!user) throw new Error('Sign in to vote in this poll.');
  const { error } = await supabase.rpc('cast_screening_poll_vote', { p_poll_id: pollId, p_option_id: optionId });
  if (error) throw new Error('Your vote was not recorded. The poll may be closed or your access may have changed.');
}

export async function reserveScreeningSeat(input: {
  screeningId: string; seatId: string; screeningTicketId?: string | null; ticketId?: string | null;
  guestPaymentOrderId?: string | null; livePaymentOrderId?: string | null; holdMinutes?: number;
}) {
  const { data, error } = await supabase.rpc('reserve_screening_seat', {
    p_screening_id: input.screeningId, p_seat_id: input.seatId,
    p_screening_ticket_id: input.screeningTicketId ?? undefined, p_ticket_id: input.ticketId ?? undefined,
    p_guest_payment_order_id: input.guestPaymentOrderId ?? undefined, p_live_payment_order_id: input.livePaymentOrderId ?? undefined,
    p_hold_minutes: input.holdMinutes ?? 10,
  });
  if (error) throw new Error(error.message);
  return data;
}

export type ScreeningCommunityConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export function subscribeScreeningCommunity(
  screeningId: string,
  onChange: () => void,
  onStatus?: (state: ScreeningCommunityConnectionState) => void,
) {
  let active = true;
  let channel: ReturnType<typeof supabase.channel> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempts = 0;

  const connect = () => {
    if (!active) return;
    onStatus?.(attempts === 0 ? 'connecting' : 'reconnecting');
    const next = supabase.channel(`screening-community:${screeningId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_chat_messages', filter: `screening_id=eq.${screeningId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_polls', filter: `screening_id=eq.${screeningId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_seats', filter: `screening_id=eq.${screeningId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_seat_reservations', filter: `screening_id=eq.${screeningId}` }, onChange)
      .subscribe((status) => {
        if (!active || channel !== next) return;
        if (status === 'SUBSCRIBED') {
          attempts = 0;
          onStatus?.('connected');
          return;
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatus?.('disconnected');
          attempts += 1;
          if (retryTimer) clearTimeout(retryTimer);
          const delay = Math.min(30_000, 1_000 * (2 ** Math.min(attempts - 1, 5)));
          retryTimer = setTimeout(() => {
            if (!active) return;
            const failed = channel;
            channel = null;
            if (failed) void supabase.removeChannel(failed);
            connect();
          }, delay);
        }
      });
    channel = next;
  };

  connect();
  return () => {
    active = false;
    if (retryTimer) clearTimeout(retryTimer);
    const current = channel;
    channel = null;
    if (current) void supabase.removeChannel(current);
    onStatus?.('disconnected');
  };
}

export type ScreeningRoomResolution = {
  screeningId: string | null;
  isHost: boolean;
  reason?: 'unlinked' | 'screening_missing' | 'ownership_mismatch';
};

/** Resolves a live room through the authenticated server-side resolver.
 * The browser never reads live_streams; viewers must hold an active canonical entitlement.
 */
export async function resolveLiveStreamScreening(streamId: string, _userId?: string | null): Promise<ScreeningRoomResolution> {
  const { data, error } = await supabase.functions.invoke('resolve-live-stream-screening', {
    body: { streamId },
  });
  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') throw new Error('Live room could not be resolved.');
  const result = data as ScreeningRoomResolution;
  if (result.screeningId !== null && typeof result.screeningId !== 'string') {
    throw new Error('Live room resolver returned an invalid screening ID.');
  }
  if (typeof result.isHost !== 'boolean') throw new Error('Live room resolver returned an invalid host flag.');
  return result;
}
