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
  { title: "Make films", description: "Develop films and series, submit projects and build your creative catalogue.", detail: "Creator", icon: Clappe¶»§q«^tÍ½Á•µ•µ‰•ÉÍ¡¥À¸ğ½Àøğ½‘¥Øøğ½‘¥Øø(€€€€€€€€€€€€ñ	ÕÑÑ½¸…Í¡¥±øñ1¥¹¬Ñ¼ôˆ½¥¹•µ„ˆùáÁ±½É”•…µ”€ñÉÉ½İI¥¡Ğ±…ÍÍ9…µ”ô‰µ°´È ´ĞÜ´Ğˆ€¼øğ½1¥¹¬øğ½	ÕÑÑ½¸ø(€€€€€€€€€€€€ñ	ÕÑÑ½¸Ù…É¥…¹Ğô‰¡½ÍĞˆ½¹±¥¬õì ¤€ôøìÍ•ÑMÑ•À À¤ìÁ•ÉÍ¥ÍĞ¡ì€¸¸¹ÁÉ•™Ì°½µÁ±•Ñ•è™…±Í”ô¤ìõôù‘¥ĞµäÁÉ•™•É•¹•Ìğ½	ÕÑÑ½¸ø(€€€€€€€€€€ğ½‘¥Øùô(€€€€€€€€€í¹½Ñ¥”€˜˜€ñÀÉ½±”ô‰ÍÑ…ÑÕÌˆ±…ÍÍ9…µ”ô‰µĞ´ĞÉ½Õ¹‘•µ±œ‰½É‘•ÈÀ´ÌÑ•áĞµÍ´Ñ•áĞµµÕÑ•µ™½É•É½Õ¹ˆùí¹½Ñ¥•ôğ½Àùô(€€€€€€€€ğ½Í•Ñ¥½¸ø(€€€€€€€€ñÍ•Ñ¥½¸±…ÍÍ9…µ”ô‰µĞ´àˆøñ È±…ÍÍ9…µ”ô‰µˆ´ĞÑ•áĞµá°™½¹ĞµÍ•µ¥‰½±ˆù¡½½Í”İ¡•É”Ñ¼¼¹•áĞğ½ Èøñ‘¥Ø±…ÍÍ9…µ”ô‰É¥…À´ĞÍ´éÉ¥µ½±Ì´È±œéÉ¥µ½±Ì´Ìˆ…É¥„µ±…‰•°ô‰¡½½Í”¡½ÜÑ¼ÕÍ”•…µ”ˆø(€€€€€€€€€íAQ!L¹µ…À ¡ìÑ¥Ñ±”°‘•ÍÉ¥ÁÑ¥½¸°‘•Ñ…¥°°¥½¸è%½¸°¡É•˜°…Ñ¥½¸ô¤€ôø€ñ…ÉÑ¥±”­•äõíÑ¥Ñ±•ô±…ÍÍ9…µ”ô‰™±•àµ¥¸µ µlÈÈÁÁát™±•àµ½°É½Õ¹‘•´Éá°‰½É‘•È‰½É‘•Èµ‰½É‘•È‰œµ…ÉÀ´ØÍ¡…‘½ÜµÍ´ˆø(€€€€€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰µˆ´Ô™±•à¥Ñ•µÌµ•¹Ñ•È©ÕÍÑ¥™äµ‰•Ñİ••¸ˆøñÍÁ…¸±…ÍÍ9…µ”ô‰É½Õ¹‘•µ™Õ±°‰œµÁÉ¥µ…Éä¼ÄÀÁà´ÌÁä´ÄÑ•áĞµáÌ™½¹ĞµÍ•µ¥‰½±Ñ•áĞµÁÉ¥µ…Éäˆùí‘•Ñ…¥±ôğ½ÍÁ…¸øñ%½¸±…ÍÍ9…µ”ô‰ ´ÔÜ´ÔÑ•áĞµÁÉ¥µ…Éäˆ…É¥„µ¡¥‘‘•¸ô‰ÑÉÕ”ˆ€¼øğ½‘¥Øø(€€€€€€€€€€€€ñ Ì±…ÍÍ9…µ”ô‰Ñ•áĞµá°™½¹ĞµÍ•µ¥‰½±ˆùíÑ¥Ñ±•ôğ½ ÌøñÀ±…ÍÍ9…µ”ô‰µĞ´È™±•à´ÄÑ•áĞµÍ´±•…‘¥¹œ´ØÑ•áĞµµÕÑ•µ™½É•É½Õ¹ˆùí‘•ÍÉ¥ÁÑ¥½¹ôğ½Àø(€€€€€€€€€€€€ñ	ÕÑÑ½¸…Í¡¥±±…ÍÍ9…µ”ô‰µĞ´ØÜµ™Õ±°ˆÙ…É¥…¹ĞõíÑ¥Ñ±”€ôôô€‰]…Ñ ˆ€ü€‰‘•™…Õ±Ğˆ€è€‰½ÕÑ±¥¹”‰ôøñ1¥¹¬Ñ¼õí¡É•™ôùí…Ñ¥½¹ôñÉÉ½İI¥¡Ğ±…ÍÍ9…µ”ô‰µ°´È ´ĞÜ´Ğˆ€¼øğ½1¥¹¬øğ½	ÕÑÑ½¸ø(€€€€€€€€€€ğ½…ÉÑ¥±”ø¥ô(€€€€€€€€ğ½‘¥Øøğ½Í•Ñ¥½¸ø(€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰µĞ´à‚ÚîÆ­y