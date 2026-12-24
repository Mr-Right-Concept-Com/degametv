import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Reaction { id: string; emoji: string; x: number }
interface Props { screeningId: string; canSend?: boolean }

const EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎬'];

export function LiveReactions({ screeningId, canSend = true }: Props) {
  const { user } = useAuth();
  const [floating, setFloating] = useState<Reaction[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    const channel = supabase.channel(`reactions:${screeningId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_reactions', filter: `screening_id=eq.${screeningId}` }, (payload) => {
        const row = payload.new as { id?: unknown; emoji?: unknown };
        const r: Reaction = {
          id: typeof row.id === 'string' ? row.id : '',
          emoji: typeof row.emoji === 'string' && EMOJIS.includes(row.emoji) ? row.emoji : '',
          x: Math.random() * 80 + 10,
        };
        if (!r.id || !r.emoji) return;
        setFloating(prev => prev.some(item => item.id === r.id) ? prev : [...prev, r]);
        const timer=setTimeout(() => {setFloating(prev => prev.filter(p => p.id !== r.id));timersRef.current.delete(r.id);},3000);
        timersRef.current.set(r.id,timer);
      })
      .subscribe();
    channelRef.current = channel;
    return () => { void supabase.removeChannel(channel); timers.forEach(timer=>clearTimeout(timer)); timers.clear(); channelRef.current=null; };
  }, [screeningId]);

  const send = async (emoji: string) => {
    const channel = channelRef.current;
    if (!user?.id || !canSend || !EMOJIS.includes(emoji) || !channel) return;

    try {
      // Persist first: database RLS is the authorization boundary. Never broadcast a
      // reaction that the caller was not permitted to create.
      const { error } = await supabase
        .from('live_reactions')
        .insert({ screening_id: screeningId, user_id: user.id, emoji });
      if (error) {
        console.warn('Live reaction was not accepted by the community policy.');
        return;
      }

      // The committed row is the only source for the animation. Do not accept
      // client-authored broadcasts, which can be forged without passing table RLS.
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
      {canSend && user?.id && (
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