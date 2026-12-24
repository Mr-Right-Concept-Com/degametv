import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Reaction { id: string; emoji: string; x: number }
interface Props { screeningId: string; canSend?: boolean }

const EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎬'];

export function LiveReactions({ screeningId, canSend = true }: Props) {
  const { user } = useAuth();
  const [floating, setFloating] = useState<Reaction[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    let active = true;
    let initialSnapshotLoaded = false;
    seenIdsRef.current.clear();

    const poll = async () => {
      const { data, error } = await supabase
        .from('live_reactions')
        .select('id,emoji')
        .eq('screening_id', screeningId)
        .order('created_at', { ascending: false })
        .limit(20);
      if (!active || error || !data) return;

      const rows = data.filter((row): row is { id: string; emoji: string } =>
        typeof row.id === 'string' && typeof row.emoji === 'string' && EMOJIS.includes(row.emoji)
      );

      if (!initialSnapshotLoaded) {
        rows.forEach(row => seenIdsRef.current.add(row.id));
        initialSnapshotLoaded = true;
        return;
      }

      const fresh = rows.filter(row => {
        if (seenIdsRef.current.has(row.id)) return false;
        seenIdsRef.current.add(row.id);
        return true;
      });

      if (!fresh.length) return;
      setFloating(previous => [
        ...previous,
        ...fresh.map(row => ({ id: row.id, emoji: row.emoji, x: Math.random() * 80 + 10 })),
      ]);

      fresh.forEach(row => {
        const timer = setTimeout(() => {
          if (active) setFloating(previous => previous.filter(item => item.id !== row.id));
          timersRef.current.delete(row.id);
        }, 3000);
        timersRef.current.set(row.id, timer);
      });
    };

    void poll();
    const interval = window.setInterval(() => void poll(), 3000);
    return () => {
      active = false;
      window.clearInterval(interval);
      timersRef.current.forEach(timer => clearTimeout(timer));
      timersRef.current.clear();
      seenIdsRef.current.clear();
    };
  }, [screeningId]);

  const send = async (emoji: string) => {
    if (!user?.id || !canSend || !EMOJIS.includes(emoji)) return;
    try {
      const { error } = await supabase
        .from('live_reactions')
        .insert({ screening_id: screeningId, user_id: user.id, emoji });
      if (error) console.warn('Live reaction was not accepted by the community policy.');
      // The next read of the committed row drives the animation; client-authored broadcasts are not trusted.
    } catch {
      console.warn('Live reaction could not be submitted.');
    }
  };

  return (
    <>
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20" aria-live="polite">
        {floating.map(reaction => (
          <div
            key={reaction.id}
            className="absolute text-3xl sm:text-4xl animate-[float_3s_ease-out_forwards]"
            style={{ left: `${reaction.x}%`, bottom: '10%' }}
          >
            {reaction.emoji}
          </div>
        ))}
      </div>
      {canSend && user?.id && (
        <div className="absolute right-3 bottom-20 sm:bottom-24 flex flex-col gap-2 z-30">
          {EMOJIS.map(emoji => (
            <button
              key={emoji}
              type="button"
              aria-label={`Send ${emoji} reaction`}
              onClick={() => void send(emoji)}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 text-xl transition-transform active:scale-90"
            >
              {emoji}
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
