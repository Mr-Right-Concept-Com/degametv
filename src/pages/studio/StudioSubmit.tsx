import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from "@/lib/routing/router-compat";
import { StudioLayout } from '@/components/studio/StudioLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useRuntimeConfig } from '@/contexts/RuntimeConfigContext';
import {
  Film, Upload, CheckCircle, AlertTriangle, ChevronRight, Loader2,
  Image as ImageIcon, Link2, ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { CONTENT_FORMATS, creatorContentSchema, baseCurrencyPricingSchema, rightsDeclarationSchema } from '@/lib/validations/creatorOS';
import { assistCreatorMetadata } from '@/lib/publishing/universalPublisher';
import { invokeFn } from '@/lib/invokeFn';
import { useMultipartMediaUpload } from '@/lib/media/useMultipartMediaUpload';

const GENRES = ['Action', 'Comedy', 'Drama', 'Horror', 'Thriller', 'Romance', 'Documentary¶»§q«^uÑ}ÑåÁ”°(€€€€€€€‘å¹…µ¥}µ•Ñ…‘…Ñ„èì(€€€€€€€€€½¹Ñ•¹ÑQåÁ”è™½É´¹ÁÉ½©•Ñ}ÑåÁ”€ôôô€±¥Ù”œ€ü€I=I}Y9Pœ€è™½É´¹ÁÉ•Í•Ñ}ÑåÁ”°(€€€€€€€€€•¹É•Ìè™½É´¹•¹É•Ì°(€€€€€€€€€…ÍÑ¹‘É•Üè™½É´¹…ÍÑ}É•İ}Ñ•áĞ°(€€€€€€€€€‘ÕÉ…Ñ¥½¹5¥¹ÕÑ•Ìè™½É´¹‘ÕÉ…Ñ¥½¹}µ¥¹ÕÑ•Ì€ü9Õµ‰•È¡™½É´¹‘ÕÉ…Ñ¥½¹}µ¥¹ÕÑ•Ì¤€èÕ¹‘•™¥¹•°(€€€€€€€€€É•±•…Í•e•…Èè™½É´¹É•±•…Í•}å•…È€ü9Õµ‰•È¡™½É´¹É•±•…Í•}å•…È¤€èÕ¹‘•™¥¹•°(€€€€€€€€€…Õ‘¥•¹•I…Ñ¥¹œè™½É´¹½¹Ñ•¹Ñ}É…Ñ¥¹œ°(€€€€€€€€€ÁÉ½‘ÕÑ¥½¹½Õ¹ÑÉäè™½É´¹ÁÉ½‘ÕÑ¥½¹}½Õ¹ÑÉä°(€€€€€€€€€Í•…Í½¹9Õµ‰•Èè™½É´¹Í•…Í½¹}¹Õµ‰•È€ü9Õµ‰•È¡™½É´¹Í•…Í½¹}¹Õµ‰•È¤€èÕ¹‘•™¥¹•°(€€€€€€€€€•Á¥Í½‘•9Õµ‰•Èè™½É´¹•Á¥Í½‘•}¹Õµ‰•È€ü9Õµ‰•È¡™½É´¹•Á¥Í½‘•}¹Õµ‰•È¤€èÕ¹‘•™¥¹•°(€€€€€€€€€±¥Ù•Ù•¹Ñ½Éµ…Ğè™½É´¹±¥Ù•}•Ù•¹Ñ}™½Éµ…Ğ°(€€€€€€€€€ÁÉ¥µ…ÉåÉÑ¥ÍĞè™½É´¹ÁÉ¥µ…Éå}…ÉÑ¥ÍĞ°(€€€€€€€€€™•…ÑÕÉ•‘ÉÑ¥ÍÑÌè™½É´¹™•…ÑÕÉ•‘}…ÉÑ¥ÍÑÌ°(€€€€€€€€€µÕÍ¥•¹É”è™½É´¹µÕÍ¥}•¹É”°(€€€€€€€€€Í¡½İ9…µ”è™½É´¹Í¡½İ}¹…µ”°(€€€€€€€€€¡½ÍÑÌè™½É´¹¡½ÍÑÌ°(€€€€€€€€€Õ•ÍÑÌè™½É´¹Õ•ÍÑÌ°(€€€€€€€€€µ•‘¥…½Éµ…Ğè™½É´¹µ•‘¥…}™½Éµ…Ğ°(€€€€€€€€€…Ñ•½ÉåQ…œè™½É´¹…Ñ•½Éå}Ñ…œ°(€€€€€€€€€Á…ÉÑ¥¥Á…¹ÑÌè™½É´¹Á…ÉÑ¥¥Á…¹ÑÌ°(€€€€€€€ô°(€€€€€€€É•±•…Í•}ÍÑÉ…Ñ•äè™½É´¹É•±•…Í•}ÍÑÉ…Ñ•ä°(€€€€€€€±¥Ù•}•Ù•¹Ñ}™½Éµ…Ğè™½É´¹±¥Ù•}•Ù•¹Ñ}™½Éµ…Ğ°(€€€€€€€½É¥¥¹…±}±…¹Õ…”è™½É´¹½É¥¥¹…±}±…¹Õ…”°(€€€€€€€ÁÉ½‘ÕÑ¥½¹}½Õ¹ÑÉäè™½É´¹ÁÉ½‘ÕÑ¥½¹}½Õ¹ÑÉä°(€€€€€€€½¹Ñ•¹Ñ}É…Ñ¥¹œè™½É´¹½¹Ñ•¹Ñ}É…Ñ¥¹œ°(€€€€€€€…ÍÁ•Ñ}É…Ñ¥¼è™½É´¹…ÍÁ•Ñ}É…Ñ¥¼°(€€€€€€€Í•…Í½¹}¹Õµ‰•Èè™½É´¹Í•…Í½¹}¹Õµ‰•È€ü9Õµ‰•È¡™½É´¹Í•…Í½¹}¹Õµ‰•È¤€è¹Õ±°°(€€€€€€€•Á¥Í½‘•}¹Õµ‰•Èè™½É´¹•Á¥Í½‘•}¹Õµ‰•È€ü9Õµ‰•È¡™½É´ºÚîÆ­yÖ6R×’Ó"#ãÄÆ&VÃäÖVF–f÷&ÖCÂôÆ&VÃãÅ6VÆV7BfÇVS×¶f÷&ÒæÖVF–öf÷&ÖGÒöåfÇVT6†ævS×·cÓç6WDf÷&Ò†cÓâ‡²ââæbÆÖVF–öf÷&ÖC§gÒ’—ÓãÅ6VÆV7EG&–vvW#ãÅ6VÆV7EfÇVRóãÂõ6VÆV7EG&–vvW#ãÅ6VÆV7D6öçFVçCãÅ6VÆV7D—FVÒfÇVSÒ%d”DTõõôD45B#åf–FVòöF67CÂõ6VÆV7D—FVÓãÅ6VÆV7D—FVÒfÇVSÒ$TD”õôôäÅ’"F—6&ÆVCäVF–òöæÇ’†6öÖ–ærv—F‚VF–ò–ævW7F–öâ“Âõ6VÆV7D—FVÓãÂõ6VÆV7D6öçFVçCãÂõ6VÆV7CãÂöF—cà¢ÂöF—cçĞ¢²Æ—fTfÆ÷rbb²ttÔ”ärrÂu5õ%E2rÂtTET4D”ôäÂrÂu$T4õ$DTEôUdTåBrÂtDô5TÔTåD%’uÒæ–æ6ÇVFW2†f÷&Òç&W6WE÷G—R’bbÆF—b6Æ74æÖSÒ&w&–Bw&–BÖ6öÇ2Ó6Ó¦w&–BÖ6öÇ2Ó"vÓB#à¢ÆF—b6Æ74æÖSÒ'76R×’Ó"#ãÄÆ&VÃä6FVv÷'’òÆVwVRò6÷W'6SÂôÆ&VÃãÄ–çWBfÇVS×¶f÷&Òæ6FVv÷'•÷FwÒöä6†ævS×¶SÓç6WDf÷&Ò†cÓâ‡²ââæbÆ6FVv÷'•÷Fs¦RçF&vWBçfÇVWÒ’—ÒÆ6V†öÆFW#Ò$6FVv÷'’ÂÆVwVRÂvÖR÷"7V&¦V7B"óãÂöF—cà¢ÆF—b6Æ74æÖSÒ'76R×’Ó"#ãÄÆ&VÃå'F–6—çG2òfVGW&VBV÷ÆSÂôÆ&VÃãÄ–çWBfÇVS×¶f÷&Òç'F–6—çG7Òöä6†ævS×¶SÓç6WDf÷&Ò†cÓâ‡²ââæbÇ'F–6—çG3¦RçF&vWBçfÇVWÒ’—ÒÆ6V†öÆFW#Ò$÷F–öæÂ"óãÂöF—cà¢ÂöF—cçĞ¢²Æ—fTfÆ÷rbbÆF—b6Æ74æÖSÒ&w&–Bw&–BÖ6öÇ2ÓvÓB6Ó¦w&–BÖ6öÇ2Ó"#à¢ÆF—b6Æ74æÖSÒ'76R×’Ó"#ãÄÆ&VÃä÷&–v–æÂÆæwVvSÂôÆ&VÃãÄ–çWBfÇVS×¶f÷&Òæ÷&–v–æÅöÆæwVvWÒöä6†ævS×¶RÓâ6WDf÷&Ò†bÓâ‡²ââæbÂ÷&–v–æÅöÆæwVvS¦RçF&vWBçfÇVWÒ’—ÒÆ6V†öÆFW#Ò$ÆæwVvRæÖR÷"$5ÓCrFr†f÷"W†×ÆRÂVævÆ—6‚÷"g"Ô4’"óãÂöF—cà¢ÆF—b6Æ74æÖSÒ'76R×’Ó"#ãÄÆ&VÃå&öGV7F–öâ6÷VçG'“ÂôÆ&VÃãÅ6VÆV7BfÇ[kºwµç