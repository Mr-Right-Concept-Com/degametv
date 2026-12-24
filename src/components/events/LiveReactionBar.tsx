import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const REACTIONS = ["❤️", "😂", "👏", "🔥", "😮", "💯"] as const;
type Reaction = { id: string; emoji: string; created_at: string };

export function LiveReactionBar({ screeningId }: { screeningId: string }) {
  const { user } = useAuth();
  const [recent, setRecent] = useState<Reaction[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [available, setAvailable] = useState(true);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from("live_reactions")
      .select("id,emoji,created_at")
      .eq("screening_id", screeningId)
      .order("created_at", { ascending: false })
      .limit(12);
    if (error) {
      setAvailable(false);
      return;
    }
    setAvailable(true);
    setRecent((data ?? []).filter((row): row is Reaction =>
      typeof row.id === "string" && typeof row.emoji === "string" && typeof row.created_at === "string"
    ));
  }, [screeningId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await refresh();
      if (!active) return;
    };
    void load();
    const channel = supabase
      .channel(`live-reactions:${screeningId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "live_reactions",
        filter: `screening_id=eq.${screeningId}`,
      }, () => { if (active) void refresh(); })
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [refresh, screeningId]);

  const send = async (emoji: string) => {
    if (!user?.id || busy) {
      if (!user?.id) toast.error("Sign in to react to this live experience.");
      return;
    }
    setBusy(emoji);
    const { error } = await supabase.from("live_reactions").insert({
      screening_id: screeningId,
      user_id: user.id,
      emoji,
    });
    if (error) {
      toast.error("Your reaction could not be sent. Please try again.");
    } else {
      void refresh();
    }
    setBusy(null);
  };

  if (!user || !available) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2" aria-label="Live reactions">
      <span className="mr-1 text-xs font-medium text-muted-foreground">React</span>
      {REACTIONS.map((emoji) => (
        <Button key={emoji} type="button" size="sm" variant="ghost" className="h-9 min-w-9 px-2 text-lg" onClick={() => void send(emoji)} disabled={busy !== null} aria-label={`Send ${emoji} reaction`}>
          {busy === emoji ? <span className="text-xs">…</span> : emoji}
        </Button>
      ))}
      {recent.length > 0 && (
        <div className="ml-auto flex items-center gap-1 border-l border-border pl-3" aria-label="Recent reactions">
          {recent.slice(0, 6).map((reaction) => <span key={reaction.id} title={reaction.created_at} className="text-sm">{reaction.emoji}</span>)}
        </div>
      )}
    </div>
  );
}
