import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clapperboard, Radio, CalendarDays, Building2, Compass, Ticket, UserRound, Sparkles, Bell, Check, Loader2 } from "lucide-react";
import { Link } from "@/lib/routing/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useBranding } from "@/components/branding/BrandingProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type Preferences = { displayName: string; handle: string; interests: string[]; notifications: { product: boolean; creator: boolean; event: boolean }; completed: boolean };
const INTERESTS = ["Films & series", "Live entertainment", "Music", "Sports & gaming", "Faith & community", "Premieres & events", "Short-form video", "Education & talk"];
const DEFAULTS: Preferences = { displayName: "", handle: "", interests: [], notifications: { product: true, creator: true, event: true }, completed: false };
const PATHS = [
  { title: "Watch", description: "Discover films, premieres and live experiences. Follow creators and keep your tickets together.", detail: "Viewer", icon: Compass, href: "/cinema", action: "Explore cinema" },
  { title: "Make films", description: "Develop films and series, submit projects and build your creative catalogue.", detail: "Creator", icon: Clappe¶»§q«^