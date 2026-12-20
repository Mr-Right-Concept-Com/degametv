import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Reaction { id: string; emoji: string; x: number }
interface Props { screeningId: string; canSend?: boolean }

const EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎬'];

export function LiveReactions({ screeningId, canSend = true }: Props) {
  const [floating, setFloating] = useState<Reaction[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    const channel = supabase.channel(`reactions:${screeningId}`)
      .on('broadcast', { event: 'reaction' }, (payload) => {
        const r: Reaction = {
          id: crypto.randomUUID(),
          emoji: typeof payload.payload?.emoji === 'string' && EMOJIS.includes(payload.payload.emoji) ? payload.payload.emoji : '',
          x: Math.random() * 80 + 10,
        };
        if(!r.emoji)return;
        setFloating(prev => [...prev, r]);
        const timer=setTimeout(() => {setFloating(prev => prev.filter(p => p.id !== r.id));timersRef.current.delete(r.id);},3000);
        timersRef.current.set(r.id,timer);
      })
      .subscribe();
    channelRef.current = channel;
    return () => { void supabase.removeChannel(channel); timers.forEach(timer=>clearTimeout(timer)); timers.clear(); channelRef.current=null; };
  }, [screeningId]);

  const send = async (emoji: string) => {
    const channel = channelRef.current;
    if (!EMOJIS.includes(emoji) || !channel) return;

    try {
      // Persist first: database RLS is the authorization boundary. Never broadcast a
      // reaction that the caller was not permitted to create.
      const { error } = await supabase
        .from('live_reactions')
        .insert({ screening_id: screeningId, emoji });
      if (error) {
        console.warn('Live reaction was not accepted by the community policy.');
        return;
      }

      const status = await channel.send({
        type: 'broadcast',
        event: 'reaction',
        payload: { emoji },
      });
      if (status !== 'ok') {
        // The durable reaction remains available to the canonical feed; realtime
        // animation is best-effort and must not be treated as the source of truth.
        console.warn('Live reaction was saved but its realtime animation was unavailable.');
      }
    } catch {
      console.warn('Live reaction could not be submitted.');
    }
  };

  return (
    <>
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
        {floating.map(r => (
          <div
            key={r.id}
            className="absolute text-3xl sm:text-4xl animate-[float_3s_ease-out_forwards]"
            style={{ left: `${r.x}%`, bottom: '10%' }}
          >
            {r.emoji}
          </div>
        ))}
      </div>
      {canSend && (
        <div className="absolute right-3 bottom-20 sm:bottom-24 flex flex-col gap-2 z-30">
          {EMOJIS.map(e => (
            <button
              key={e}
              type="button"
              aria-label={`Send ${e} reaction`}
              onClick={() => void send(e)}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 text-xl transition-transform active:scale-90"
            >
              {e}
            </button>
          ))}
        </div>
      )}
      <style>{`
        @keyframes float {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-300px) scale(1.4); opacity: 0; }
        }
      `}</style>
    </>
  );
}