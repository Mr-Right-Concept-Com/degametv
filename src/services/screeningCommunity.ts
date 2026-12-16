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
  const { error } = await supabase.from('screening_chat_messages').insert({ screening_id: screeningId, user_id: userId, body: clean });
  if (error) throw new Error(error.message);
}

export async function moderateScreeningMessage(messageId: string, changes: { is_pinned?: boolean; is_hidden?: boolean }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in is required.');
  const { error } = await supabase.from('screening_chat_messages').update({ ...changes, moderated_by: user.id, moderated_at: new Date().toISOString() }).eq('id', messageId);
  if (error) throw new Error(error.message);
}

export async function createScreeningPoll(screeningId: string, userId: string, question: string, labels: string[]) {
  const cleanQuestion = question.trim();
  const options = labels.map(label => label.trim()).filter(Boolean);
  if (!cleanQuestion || options.length < 2 || options.length > 8) throw new Error('Add a question and between two and eight options.');
  const { data: poll, error } = await supabase.from('screening_polls').insert({ screening_id: screeningId, created_by: userId, question: cleanQuestion, is_active: true }).select('id').single();
  if (error || !poll) throw new Error(error?.message || 'Poll could not be created.');
  const { error: optionError } = await supabase.from('screening_poll_options').insert(options.map((label, position) => ({ poll_id: poll.id, label, position })));
  if (optionError) throw new Error(optionError.message);
}

export async function voteScreeningPoll(pollId: string, optionId: string) {
  const { error } = await supabase.rpc('cast_screening_poll_vote', { p_poll_id: pollId, p_option_id: optionId });
  if (error) throw new Error(error.message);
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

export function subscribeScreeningCommunity(screeningId: string, onChange: () => void) {
  const channel = supabase.channel(`screening-community:${screeningId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_chat_messages', filter: `screening_id=eq.${screeningId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_polls', filter: `screening_id=eq.${screeningId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_seats', filter: `screening_id=eq.${screeningId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'screening_seat_reservations', filter: `screening_id=eq.${screeningId}` }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}

export type ScreeningRoomResolution = {
  screeningId: string | null;
  isHost: boolean;
  reason?: 'unlinked' | 'screening_missing' | 'ownership_mismatch';
};

/** Resolves only through live_streams.screening_id -> screenings.id -> content.creator_id. */
export async function resolveLiveStreamScreening(streamId: string, userId?: string | null): Promise<ScreeningRoomResolution> {
  const { data: stream, error: streamError } = await supabase
    .from('live_streams').select('creator_id,screening_id').eq('id', streamId).maybeSingle();
  if (streamError) throw new Error(streamError.message);
  if (!stream?.screening_id) return { screeningId: null, isHost: false, reason: 'unlinked' };

  const { data: screening, error: screeningError } = await supabase
    .from('screenings').select('id,content_id').eq('id', stream.screening_id).maybeSingle();
  if (screeningError) throw new Error(screeningError.message);
  if (!screening) return { screeningId: null, isHost: false, reason: 'screening_missing' };

  const { data: content, error: contentError } = await supabase
    .from('content').select('creator_id').eq('id', screening.content_id).maybeSingle();
  if (contentError) throw new Error(contentError.message);
  if (!content?.creator_id || content.creator_id !== stream.creator_id) {
    return { screeningId: null, isHost: false, reason: 'ownership_mismatch' };
  }
  return { screeningId: screening.id, isHost: Boolean(userId && userId === content.creator_id) };
}
