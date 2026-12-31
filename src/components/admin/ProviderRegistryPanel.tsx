import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { invokeFn } from '@/lib/invokeFn';
import { fetchDeGameApi } from '@/lib/degameApi';
import { toast } from 'sonner';
import { z } from 'zod';
import { Loader2, RefreshCw, Trash2, ShieldCheck, Mail } from 'lucide-react';

type Capability = 'payments'|'identity'|'bank_verification'|'video_delivery'|'email'|'live_streaming'|'fx_rates'|'storage'|'cdn'|'drm'|'sms'|'push'|'geolocation'|'analytics'|'ai_text'|'ai_moderation'|'ai_embeddings'|'dns_resolution'|'domain_ssl'|'media_storage'|'media_scanner'|'media_transcoder'|'live_destinations'|'live_relay';
type Provider = { id:string; capability:Capability; provider_key:string; enabled:boolean; is_live:boolean; base_url:string|null; endpoints:Record<string,unknown>; settings:Record<string,unknown>; updated_at:string; removed_at:string|null; priority:number; hasTestCredential:boolean; hasLiveCredential:boolean; hasTestWebhookSecret:boolean; hasLiveWebhookSecret:boolean; health_status:'unknown'|'healthy'|'unhealthy'; health_check¶»§q«^