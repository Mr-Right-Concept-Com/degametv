import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from "@/lib/routing/router-compat";
import { Play, Mail, Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useBranding } from '@/components/branding/BrandingProvider';
import { buildAuthCallbackUrl } from '@/lib/auth-redirect';

const emailSchema = z.string().email('Please enter a valid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const fullNameSchema = z.string().trim().min(2, 'Enter your full name').max(100, 'Name must be 100 characters or fewer');

function safeInternalReturnTo(value: string | null | undefined, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0) return fallback;
  const containsControlCharacter = typeof value === 'string' && [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || containsControlCharacter) return fallback;
  try {
    const parsed = new URL(value, win¶»§q«^