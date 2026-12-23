import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageCircle, X, Send, Loader2, Bot, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLocation } from '@/lib/routing/router-compat';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const fallbackReply = "Sorry, I'm having trouble right now. Please try again in a moment.";

function isConciergeResponse(value: unknown): value is { reply: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const reply = (value as Record<string, unknown>).reply;
  return typeof reply === 'string' && reply.trim().length > 0 && reply.length <= 8000;
}

export function AIConcierge() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi! ðŸ‘‹ I'm DeGame AI. Ask me about screenings, ticket prices, showtimes, or how things work!" },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
   ¶»§q«^