import React, { useEffect, useRef, useState } from 'react';
import { get, set } from 'idb-keyval';
import { getSafeCustomDomain } from '../lib/publicLinks';
import {
  Link2,
  User as UserIcon,
  Palette,
  Share2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Check,
  ExternalLink,
  Smartphone,
  Monitor,
  Upload,
  Save,
  Loader2,
  Eye,
  EyeOff,
  MousePointerClick,
  BarChart3,
  Sparkles,
  Image as ImageIcon,
  X,
  CheckCircle2,
  AlertCircle,
  AlignLeft,
  AlignCenter,
  Film,
  Video,
  LayoutTemplate,
  ChevronDown,
  Volume2,
  VolumeX,
  Move
} from 'lucide-react';
import {
  BioPageCanvas,
  BioPageData,
  BioLinkItem,
  BioLinkIcon,
  BioLinkType,
  BioSocialItem,
  BioSocialPlatform,
  BioButtonStyle,
  BioHeaderLayout,
  BioImageEffect,
  BioMediaCard,
  BioMediaCardAspect,
  BioMediaCardKind,
  BioImageCardTextPosition,
  BioImageCardOverlayStyle,
  BioImageCardButtonStyle,
  BioImageCardTextSize,
  BIO_THEME_PRESETS,
  BIO_FONT_OPTIONS,
  parseExternalVideoEmbed,
  renderBioLinkIcon,
  renderBioSocialIcon
} from './PublicBioView';
import { convertToWebP } from '../utils/imageOptimizer';
import {
  extractVideoThumbnail,
  uploadFileWithProgress,
  isVideoFile,
  isVideoUrl
} from '../utils/videoUtils';

const LINK_ICON_OPTIONS: { value: BioLinkIcon; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'camera', label: 'Câmera / Portfólio' },
  { value: 'newspaper', label: 'Blog / Editorial' },
  { value: 'users', label: 'Portal do Cliente' },
  { value: 'briefcase', label: 'Orçamento' },
  { value: 'calendar', label: 'Agenda / Data' },
  { value: 'globe', label: 'Website' },
  { value: 'heart', label: 'Casamentos / Favoritos' },
  { value: 'video', label: 'Filmes / Reels' },
  { value: 'shopping-bag', label: 'Loja / Álbuns' },
  { value: 'mail', label: 'E-mail' },
  { value: 'map-pin', label: 'Localização' },
  { value: 'sparkles', label: 'Destaque' },
  { value: 'link', label: 'Link Geral' }
];

const LINK_TYPE_OPTIONS: { value: BioLinkType; label: string }[] = [
  { value: 'url', label: 'Link (URL)' },
  { value: 'whatsapp', label: 'WhatsApp Direto' },
  { value: 'portfolio', label: 'Portfólio / Site' },
  { value: 'portal', label: 'Portal / Galeria' },
  { value: 'orcamento', label: 'Orçamento' },
  { value: 'blog', label: 'Blog / Artigos' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' }
];

const SOCIAL_PLATFORM_OPTIONS: { value: BioSocialPlatform; label: string; placeholder: string }[] = [
  { value: 'instagram', label: 'Instagram', placeholder: '@seuestudio ou https://instagram.com/...' },
  { value: 'whatsapp', label: 'WhatsApp', placeholder: '5511999999999' },
  { value: 'website', label: 'Website', placeholder: 'https://seusite.com.br' },
  { value: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@seucanal' },
  { value: 'tiktok', label: 'TikTok', placeholder: '@seuestudio' },
  { value: 'pinterest', label: 'Pinterest', placeholder: 'https://pinterest.com/seuestudio' },
  { value: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/seuestudio' },
  { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
  { value: 'email', label: 'E-mail', placeholder: 'contato@seuestudio.com.br' }
];

function sanitizeSlug(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function buildDefaultBio(
  ownerId: string,
  user: any,
  userProfile: any,
  userSite?: any
): BioPageData {
  const studioName =
    userSite?.studioName ||
    userSite?.brandName ||
    userProfile?.studioName ||
    userProfile?.displayName ||
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : 'Meu Estúdio');

  const rawSlugSource =
    userSite?.slug ||
    studioName ||
    (user?.email ? user.email.split('@')[0] : 'meu-estudio');

  const cleanSlug = sanitizeSlug(rawSlugSource) || `studio-${Date.now().toString(36)}`;

  const host = typeof window !== 'undefined' ? window.location.origin : 'https://site.framepro.click';
  const safeCustomDomain = getSafeCustomDomain(userSite?.customDomain);
  const siteUrl = safeCustomDomain
    ? `https://${safeCustomDomain}`
    : userSite?.slug
      ? `${host}/${userSite.slug}`
      : host;

  const rawPhone =
    userSite?.whatsapp ||
    userSite?.contactPhone ||
    userProfile?.phone ||
    '';

  const rawInstagram =
    userSite?.instagram ||
    userProfile?.instagram ||
    '';

  const rawAvatar =
    [userSite?.bioPhotoUrl, userProfile?.photoURL, user?.photoURL, userSite?.logoUrl].find(
      (u) => typeof u === 'string' && u.trim() !== '' && !u.includes('1472099645785-5658abf4ff4e')
    ) || '';

  return {
    ownerId,
    slug: cleanSlug,
    published: true,
    themePreset: 'clean-editorial',
    headerLayout: 'classic',
    socialsPosition: 'bottom',
    displayName: studioName.toUpperCase(),
    eyebrow: 'FOTOGRAFIA • DIREÇÃO EDITORIAL',
    bioText:
      userSite?.heroSubtitle ||
      'Transformando momentos reais e emoções autênticas em memórias inesquecíveis.',
    tagline: '',
    avatarUrl: rawAvatar,
    avatarSize: 'lg',
    avatarPosition: '50% 15%',
    coverBannerUrl: userSite?.heroBgUrl || '',
    coverPositionX: 50,
    coverPositionY: 50,
    bgImageUrl: '',
    bgVideoUrl: '',
    bgPositionX: 50,
    bgPositionY: 50,
    bgVideoAutoplay: true,
    bgVideoSoundEnabled: false,
    bgImageOverlayOpacity: 0.72,
    bgColor: '#FFFFFF',
    surfaceColor: '#F9FAFB',
    textColor: '#101828',
    mutedColor: '#667085',
    accentColor: '#475467',
    buttonTextColor: '#101828',
    titleFont: 'Raleway',
    bodyFont: 'Poppins',
    buttonStyle: 'line',
    showNumbers: true,
    alignment: 'left',
    imageEffect: 'soft_zoom',
    showFooterCredit: true,
    footerCreditText: 'Criado com Frame+',
    cards: [],
    links: [
      {
        id: 'lnk_1',
        label: 'RESERVE SUA DATA',
        subtitle: '',
        url: rawPhone ? `https://wa.me/${String(rawPhone).replace(/\D/g, '')}` : 'https://wa.me/',
        type: 'whatsapp',
        icon: 'whatsapp',
        active: true,
        whatsappPhone: String(rawPhone || ''),
        whatsappMessage: 'Olá! Gostaria de verificar disponibilidade de data e valores.'
      },
      {
        id: 'lnk_2',
        label: 'NOSSO TRABALHO',
        subtitle: '',
        url: siteUrl,
        type: 'portfolio',
        icon: 'camera',
        active: true
      },
      {
        id: 'lnk_3',
        label: 'NOSSO BLOG',
        subtitle: '',
        url: siteUrl,
        type: 'blog',
        icon: 'newspaper',
        active: true
      },
      {
        id: 'lnk_4',
        label: 'PORTAL DO CLIENTE',
        subtitle: '',
        url: siteUrl,
        type: 'portal',
        icon: 'users',
        active: true
      },
      {
        id: 'lnk_5',
        label: 'ORÇAMENTO & CONTATO',
        subtitle: '',
        url: rawPhone ? `https://wa.me/${String(rawPhone).replace(/\D/g, '')}` : `${siteUrl}#contato`,
        type: 'orcamento',
        icon: 'briefcase',
        active: true
      }
    ],
    socials: [
      {
        id: 'soc_1',
        platform: 'instagram',
        url: rawInstagram || 'https://instagram.com/',
        active: true
      },
      {
        id: 'soc_2',
        platform: 'whatsapp',
        url: rawPhone ? String(rawPhone) : 'https://wa.me/',
        active: true
      },
      {
        id: 'soc_3',
        platform: 'website',
        url: siteUrl,
        active: true
      }
    ],
    viewsCount: 0,
    totalClicks: 0
  };
}

function AccordionSection({
  title,
  summary,
  isOpen,
  onToggle,
  children
}: {
  title: string;
  summary?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-gray-100 dark:border-zinc-800 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 py-3.5 text-left bg-transparent cursor-pointer group"
      >
        <div className="min-w-0">
          <span
            className={`block text-xs font-bold uppercase tracking-wider transition-colors ${
              isOpen
                ? 'text-[#D05634]'
                : 'text-gray-800 dark:text-zinc-200 group-hover:text-[#D05634]'
            }`}
          >
            {title}
          </span>
          {summary && !isOpen && (
            <span className="block text-[11px] text-gray-400 dark:text-zinc-500 truncate mt-0.5">
              {summary}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#D05634]' : 'text-gray-400 group-hover:text-gray-700'
          }`}
        />
      </button>
      {isOpen && <div className="pb-5 pt-1 space-y-4">{children}</div>}
    </div>
  );
}

function FocalPositionControl({
  mediaUrl,
  isVideo,
  posX,
  posY,
  onChange,
  label = 'Posição / Enquadramento'
}: {
  mediaUrl: string;
  isVideo?: boolean;
  posX: number;
  posY: number;
  onChange: (x: number, y: number) => void;
  label?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)));
    onChange(x, y);
  };

  return (
    <div className="space-y-2.5 pt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700 dark:text-zinc-300">
          <Move className="w-3.5 h-3.5 text-[#D05634]" />
          {label}
        </span>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => onChange(50, 15)}
            className="text-gray-500 hover:text-[#D05634] bg-transparent cursor-pointer"
          >
            Topo
          </button>
          <button
            type="button"
            onClick={() => onChange(50, 50)}
            className="text-gray-500 hover:text-[#D05634] bg-transparent cursor-pointer"
          >
            Centro
          </button>
          <button
            type="button"
            onClick={() => onChange(50, 85)}
            className="text-gray-500 hover:text-[#D05634] bg-transparent cursor-pointer"
          >
            Base
          </button>
        </div>
      </div>

      <div
        ref={frameRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="relative w-full h-32 rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-700 bg-zinc-900 cursor-crosshair select-none touch-none"
        title="Clique ou arraste para reposicionar o foco"
      >
        {isVideo ? (
          <video
            src={mediaUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover pointer-events-none"
            style={{ objectPosition: `${posX}% ${posY}%` }}
          />
        ) : (
          <img
            src={mediaUrl}
            alt="Prévia de enquadramento"
            className="w-full h-full object-cover pointer-events-none"
            style={{ objectPosition: `${posX}% ${posY}%` }}
            referrerPolicy="no-referrer"
          />
        )}
        <div
          className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white bg-[#D05634]/85 shadow-md pointer-events-none"
          style={{ left: `${posX}%`, top: `${posY}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
            <span>Horizontal (X)</span>
            <span className="font-mono font-semibold">{posX}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={posX}
            onChange={(e) => onChange(Number(e.target.value), posY)}
            className="w-full accent-[#D05634]"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
            <span>Vertical (Y)</span>
            <span className="font-mono font-semibold">{posY}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={posY}
            onChange={(e) => onChange(posX, Number(e.target.value))}
            className="w-full accent-[#D05634]"
          />
        </div>
      </div>
    </div>
  );
}

export function LinkBioBuilderView({
  user,
  userProfile
}: {
  user: any;
  userProfile?: any;
}) {
  const ownerId = user?.uid || userProfile?.uid || user?.email || 'default';
  const [bio, setBio] = useState<BioPageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeEditorTab, setActiveEditorTab] = useState<'links' | 'cards' | 'perfil' | 'aparencia' | 'compartilhar'>('links');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [expandedLinkId, setExpandedLinkId] = useState<string | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [uploadingField, setUploadingField] = useState<'avatar' | 'cover' | 'bg' | null>(null);
  const [fieldUploadProgress, setFieldUploadProgress] = useState<number>(0);
  const [uploadingCardId, setUploadingCardId] = useState<string | null>(null);
  const [cardUploadProgress, setCardUploadProgress] = useState<number>(0);

  const toggleSection = (sectionKey: string) => {
    setOpenSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const persistedUrlsRef = useRef<Set<string>>(new Set());
  const sessionUploadedUrlsRef = useRef<Set<string>>(new Set());

  const userEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
  const linkedIds = Array.from(
    new Set(
      [
        user?.uid,
        user?.crmId,
        ...(Array.isArray(user?.linkedUids) ? user.linkedUids : []),
        userProfile?.uid,
        userProfile?.crmId,
        ...(Array.isArray(userProfile?.linkedUids) ? userProfile.linkedUids : [])
      ]
        .filter(Boolean)
        .map((id: any) => String(id).trim())
    )
  );
  const linkedIdsKey = linkedIds.join(',');
  const backupKeys = Array.from(
    new Set([
      `frame_bio_${ownerId}`,
      ...linkedIds.map((id) => `frame_bio_${id}`),
      ...(userEmail ? [`frame_bio_email_${userEmail}`] : [])
    ])
  );

  const bioRef = useRef<BioPageData | null>(null);
  const hasUnsavedChangesRef = useRef(false);
  const isHydratedRef = useRef(false);
  const editSeqRef = useRef(0);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const backupKeysRef = useRef<string[]>(backupKeys);
  backupKeysRef.current = backupKeys;
  const userCtxRef = useRef({ ownerId, userEmail, linkedIds });
  userCtxRef.current = { ownerId, userEmail, linkedIds };

  const persistBioBackupLocally = (data: BioPageData | null) => {
    if (!data || typeof window === 'undefined') return;
    const { ownerId: curOwnerId, userEmail: curEmail } = userCtxRef.current;
    const snapshot = {
      ...data,
      ownerId: data.ownerId || curOwnerId,
      ...(curEmail ? { ownerEmail: curEmail } : {}),
      updatedAt: data.updatedAt || new Date().toISOString()
    };
    const serialized = JSON.stringify(snapshot);
    for (const key of backupKeysRef.current) {
      try {
        localStorage.setItem(key, serialized);
      } catch {}
      set(key, snapshot).catch(() => {});
    }
  };

  const loadLocalBioBackup = async (): Promise<BioPageData | null> => {
    if (typeof window === 'undefined') return null;
    let best: BioPageData | null = null;
    let bestMs = -1;
    const consider = (raw: any) => {
      if (!raw || typeof raw !== 'object' || !raw.slug) return;
      const ms = raw.updatedAt ? new Date(raw.updatedAt).getTime() : 0;
      const validMs = Number.isFinite(ms) ? ms : 0;
      if (!best || validMs > bestMs) {
        best = raw as BioPageData;
        bestMs = validMs;
      }
    };
    for (const key of backupKeysRef.current) {
      try {
        const idbVal = await get(key);
        consider(idbVal);
      } catch {}
      try {
        const lsRaw = localStorage.getItem(key);
        if (lsRaw) consider(JSON.parse(lsRaw));
      } catch {}
    }
    return best;
  };

  const collectBioUploadUrls = (data: Partial<BioPageData> | null): string[] => {
    if (!data) return [];
    const urls: string[] = [];
    const pushIfUpload = (u?: string) => {
      if (typeof u === 'string' && u.includes('/uploads/')) {
        urls.push(u.split('?')[0].split('#')[0].trim());
      }
    };
    pushIfUpload(data.avatarUrl);
    pushIfUpload(data.coverBannerUrl);
    pushIfUpload(data.bgImageUrl);
    pushIfUpload(data.bgVideoUrl);
    if (Array.isArray(data.cards)) {
      for (const c of data.cards) {
        pushIfUpload(c?.mediaUrl);
        pushIfUpload(c?.thumbnailUrl);
      }
    }
    return Array.from(new Set(urls));
  };

  const deleteTransientUrlsIfUnused = (candidates: Array<string | undefined>) => {
    const toDelete = Array.from(
      new Set(
        candidates
          .filter((u): u is string => typeof u === 'string' && u.includes('/uploads/'))
          .map((u) => u.split('?')[0].split('#')[0].trim())
          .filter((u) => !persistedUrlsRef.current.has(u))
      )
    );
    if (toDelete.length === 0) return;
    toDelete.forEach((u) => sessionUploadedUrlsRef.current.delete(u));
    fetch('/api/delete-files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: toDelete })
    }).catch(() => {});
  };

  const persistBioToServer = (
    explicitBio?: BioPageData | null,
    options?: { silent?: boolean; keepalive?: boolean }
  ): Promise<boolean> => {
    const run = async (): Promise<boolean> => {
      const target = explicitBio || bioRef.current;
      if (!target) return false;
      const cleanSlug = sanitizeSlug(target.slug);
      if (!cleanSlug) {
        if (!options?.silent) {
          setSaveFeedback({ type: 'error', text: 'Defina um endereço (slug) válido antes de salvar.' });
        }
        return false;
      }

      const seqAtSend = editSeqRef.current;
      const { ownerId: curOwnerId, userEmail: curEmail, linkedIds: curLinkedIds } = userCtxRef.current;
      const payload = {
        ...target,
        ownerId: target.ownerId || curOwnerId,
        ...(curEmail ? { ownerEmail: curEmail } : {}),
        ...(curLinkedIds.length > 0 ? { linkedIds: curLinkedIds } : {}),
        slug: cleanSlug,
        updatedAt: target.updatedAt || new Date().toISOString()
      };

      persistBioBackupLocally(payload);

      if (!options?.silent) {
        setIsSaving(true);
        setSaveFeedback(null);
      }

      const maxAttempts = options?.keepalive ? 1 : 3;
      let lastErrorText = 'Erro de conexão ao salvar. Tente novamente.';

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          const response = await fetch('/api/bios', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(curEmail ? { 'x-user-email': curEmail } : {}),
              ...(curOwnerId && curOwnerId !== 'default' ? { 'x-user-id': curOwnerId } : {})
            },
            body: JSON.stringify(payload),
            ...(options?.keepalive ? { keepalive: true } : {})
          });

          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          const result = contentType.includes('application/json') ? await response.json() : null;

          if (!response.ok || !result) {
            lastErrorText = result?.error || 'Não foi possível salvar o Link na Bio.';
            if (response.status >= 400 && response.status < 500) {
              if (!options?.silent) {
                setSaveFeedback({ type: 'error', text: lastErrorText });
              }
              if (!options?.silent) setIsSaving(false);
              return false;
            }
          } else {
            const keptSet = new Set<string>(collectBioUploadUrls(result));
            const discardedSessionUrls = Array.from<string>(sessionUploadedUrlsRef.current).filter(
              (u: string) => !keptSet.has(u)
            );
            if (discardedSessionUrls.length > 0 && !options?.keepalive) {
              fetch('/api/delete-files', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ urls: discardedSessionUrls })
              }).catch(() => {});
            }
            persistedUrlsRef.current = keptSet;
            sessionUploadedUrlsRef.current = new Set();

            if (editSeqRef.current === seqAtSend) {
              bioRef.current = result;
              hasUnsavedChangesRef.current = false;
              setBio(result);
              setHasUnsavedChanges(false);
              persistBioBackupLocally(result);
            } else if (bioRef.current && !bioRef.current.id && result.id) {
              const patched = { ...bioRef.current, id: result.id, createdAt: result.createdAt };
              bioRef.current = patched;
              setBio(patched);
              persistBioBackupLocally(patched);
            }

            if (!options?.silent) {
              setSaveFeedback({
                type: 'success',
                text: 'Link na Bio salvo e pronto para usar no seu Instagram!'
              });
              setTimeout(() => {
                setSaveFeedback((curr) => (curr?.type === 'success' ? null : curr));
              }, 4000);
            }
            if (!options?.silent) setIsSaving(false);
            return true;
          }
        } catch (err) {
          console.error(`Error saving bio (attempt ${attempt + 1}):`, err);
        }

        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        }
      }

      if (!options?.silent) {
        setSaveFeedback({ type: 'error', text: lastErrorText });
        setIsSaving(false);
      }
      return false;
    };

    const next = saveQueueRef.current.catch(() => false).then(run);
    saveQueueRef.current = next;
    return next;
  };

  const scheduleAutoSave = (delayMs = 550) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      if (hasUnsavedChangesRef.current && bioRef.current) {
        persistBioToServer(bioRef.current, { silent: true });
      }
    }, delayMs);
  };

  const flushBioKeepalive = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const target = bioRef.current;
    if (!target || (!hasUnsavedChangesRef.current && target.id)) return;
    const cleanSlug = sanitizeSlug(target.slug);
    if (!cleanSlug) return;
    persistBioBackupLocally(target);
    const { ownerId: curOwnerId, userEmail: curEmail, linkedIds: curLinkedIds } = userCtxRef.current;
    try {
      fetch('/api/bios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(curEmail ? { 'x-user-email': curEmail } : {}),
          ...(curOwnerId && curOwnerId !== 'default' ? { 'x-user-id': curOwnerId } : {})
        },
        body: JSON.stringify({
          ...target,
          ownerId: target.ownerId || curOwnerId,
          ...(curEmail ? { ownerEmail: curEmail } : {}),
          ...(curLinkedIds.length > 0 ? { linkedIds: curLinkedIds } : {}),
          slug: cleanSlug,
          updatedAt: target.updatedAt || new Date().toISOString()
        }),
        keepalive: true
      }).catch(() => {});
      hasUnsavedChangesRef.current = false;
    } catch {}
  };

  useEffect(() => {
    const onBeforeUnload = () => flushBioKeepalive();
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onBeforeUnload);
      flushBioKeepalive();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadBio = async () => {
      if (!isHydratedRef.current) {
        setIsLoading(true);
      }
      try {
        const qp = new URLSearchParams();
        qp.set('ownerId', ownerId);
        if (userEmail) qp.set('email', userEmail);
        if (linkedIds.length > 0) qp.set('linkedIds', linkedIds.join(','));
        const reqHeaders: Record<string, string> = {
          ...(userEmail ? { 'x-user-email': userEmail } : {}),
          ...(ownerId && ownerId !== 'default' ? { 'x-user-id': ownerId } : {})
        };

        let biosList: BioPageData[] | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const biosRes = await fetch(`/api/bios?${qp.toString()}`, { headers: reqHeaders });
            const ct = (biosRes.headers.get('content-type') || '').toLowerCase();
            if (biosRes.ok && ct.includes('application/json')) {
              const parsed = await biosRes.json();
              if (Array.isArray(parsed)) {
                biosList = parsed;
                break;
              }
            }
          } catch {}
          if (!active) return;
          if (attempt < 2) await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }

        const sitesRes = await fetch(`/api/sites?${qp.toString()}`, { headers: reqHeaders }).catch(() => null);

        let existingBio: BioPageData | null = null;
        if (Array.isArray(biosList) && biosList.length > 0) {
          existingBio = [...biosList].sort((a, b) => {
            const ta = a?.updatedAt ? new Date(a.updatedAt).getTime() : 0;
            const tb = b?.updatedAt ? new Date(b.updatedAt).getTime() : 0;
            return tb - ta;
          })[0];
        }

        let userSite: any = null;
        if (sitesRes && sitesRes.ok) {
          try {
            const sites = await sitesRes.json();
            if (Array.isArray(sites) && sites.length > 0) {
              userSite = sites[0];
            }
          } catch {}
        }

        const localBackup = await loadLocalBioBackup();

        if (!active) return;
        // If user already started editing in this mount, do not clobber active edits
        if (hasUnsavedChangesRef.current && bioRef.current && editSeqRef.current > 0) {
          isHydratedRef.current = true;
          return;
        }

        const serverMs = existingBio?.updatedAt ? new Date(existingBio.updatedAt).getTime() : 0;
        const localMs = localBackup?.updatedAt ? new Date(localBackup.updatedAt).getTime() : 0;

        if (existingBio && (!localBackup || serverMs >= localMs)) {
          const loaded = {
            ...buildDefaultBio(ownerId, user, userProfile, userSite),
            ...existingBio
          };
          persistedUrlsRef.current = new Set(collectBioUploadUrls(existingBio));
          sessionUploadedUrlsRef.current = new Set();
          bioRef.current = loaded;
          hasUnsavedChangesRef.current = false;
          isHydratedRef.current = true;
          setBio(loaded);
          setHasUnsavedChanges(false);
          persistBioBackupLocally(loaded);
        } else if (localBackup) {
          const recovered: BioPageData = {
            ...buildDefaultBio(ownerId, user, userProfile, userSite),
            ...localBackup,
            id: existingBio?.id || localBackup.id,
            ownerId: localBackup.ownerId || ownerId
          };
          persistedUrlsRef.current = new Set(collectBioUploadUrls(recovered));
          sessionUploadedUrlsRef.current = new Set();
          bioRef.current = recovered;
          hasUnsavedChangesRef.current = true;
          isHydratedRef.current = true;
          setBio(recovered);
          setHasUnsavedChanges(true);
          // Re-sync recovered bio back to server & Cloudflare R2 immediately
          persistBioToServer(recovered, { silent: true });
        } else {
          const initialBio = buildDefaultBio(ownerId, user, userProfile, userSite);
          persistedUrlsRef.current = new Set();
          sessionUploadedUrlsRef.current = new Set();
          bioRef.current = initialBio;
          hasUnsavedChangesRef.current = true;
          isHydratedRef.current = true;
          setBio(initialBio);
          setHasUnsavedChanges(true);
          persistBioBackupLocally(initialBio);
          // Persist initial Bio immediately so slug/profile exist across deploys
          persistBioToServer(initialBio, { silent: true });
        }
      } catch (err) {
        console.error('Error loading Link na Bio:', err);
        const localBackup = await loadLocalBioBackup();
        if (active && !(hasUnsavedChangesRef.current && bioRef.current)) {
          const fallback = localBackup || buildDefaultBio(ownerId, user, userProfile);
          bioRef.current = fallback;
          isHydratedRef.current = true;
          setBio(fallback);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadBio();
    return () => {
      active = false;
    };
  }, [ownerId, userEmail, linkedIdsKey]);

  const updateBio = (patch: Partial<BioPageData>) => {
    editSeqRef.current += 1;
    const nowIso = new Date().toISOString();
    if (bioRef.current) {
      const next: BioPageData = { ...bioRef.current, ...patch, updatedAt: nowIso };
      bioRef.current = next;
      hasUnsavedChangesRef.current = true;
      persistBioBackupLocally(next);
      setBio(next);
    } else {
      setBio((prev) => {
        if (!prev) return prev;
        const next: BioPageData = { ...prev, ...patch, updatedAt: nowIso };
        bioRef.current = next;
        hasUnsavedChangesRef.current = true;
        persistBioBackupLocally(next);
        return next;
      });
    }
    setHasUnsavedChanges(true);
    scheduleAutoSave(450);
  };

  const getPublicBioUrl = (slug: string) => {
    const clean = sanitizeSlug(slug);
    if (typeof window === 'undefined') return `/bio/${clean}`;
    return `${window.location.origin}/bio/${clean}`;
  };

  const handleSave = async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await persistBioToServer(bioRef.current, { silent: false });
  };

  const handleCopyUrl = async () => {
    if (!bio?.slug) return;
    try {
      await navigator.clipboard.writeText(getPublicBioUrl(bio.slug));
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {}
  };

  const handleUploadImage = async (
    file: File | undefined,
    field: 'avatar' | 'cover' | 'bg'
  ) => {
    if (!file || !bio) return;
    setUploadingField(field);
    setFieldUploadProgress(5);
    setSaveFeedback(null);

    const isVid = field !== 'avatar' && isVideoFile(file);
    const previousUrl =
      field === 'avatar'
        ? bio.avatarUrl
        : field === 'cover'
          ? bio.coverBannerUrl
          : isVid
            ? bio.bgVideoUrl
            : bio.bgImageUrl;

    try {
      const fileToSend = isVid
        ? file
        : await convertToWebP(file, {
            quality: 0.9,
            maxDimension: field === 'avatar' ? 1200 : 2400
          });
      const formData = new FormData();
      formData.append('file', fileToSend);
      formData.append('folder', isVid ? 'link-bio/videos' : 'link-bio');
      formData.append('ownerId', ownerId);

      const data = await uploadFileWithProgress('/api/upload', formData, (pct) => {
        setFieldUploadProgress(pct);
      });
      const uploadedUrl = data?.url || data?.fileUrl;
      if (uploadedUrl) {
        if (uploadedUrl.includes('/uploads/')) {
          sessionUploadedUrlsRef.current.add(uploadedUrl.split('?')[0].split('#')[0].trim());
        }
        if (previousUrl && previousUrl !== uploadedUrl) {
          deleteTransientUrlsIfUnused([previousUrl]);
        }
        if (field === 'avatar') updateBio({ avatarUrl: uploadedUrl });
        if (field === 'cover') updateBio({ coverBannerUrl: uploadedUrl });
        if (field === 'bg') {
          if (isVid) {
            updateBio({
              bgVideoUrl: uploadedUrl,
              bgVideoAutoplay: bio.bgVideoAutoplay !== false,
              ...(typeof bio.bgImageOverlayOpacity !== 'number' || bio.bgImageOverlayOpacity >= 0.85
                ? { bgImageOverlayOpacity: 0.55 }
                : {})
            });
          } else {
            updateBio({
              bgImageUrl: uploadedUrl,
              ...(typeof bio.bgImageOverlayOpacity !== 'number' || bio.bgImageOverlayOpacity >= 0.85
                ? { bgImageOverlayOpacity: 0.68 }
                : {})
            });
          }
        }
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Erro ao enviar mídia. Tente novamente.'
      });
    } finally {
      setUploadingField(null);
      setFieldUploadProgress(0);
    }
  };

  const handleApplyPreset = (presetId: BioPageData['themePreset']) => {
    const preset = BIO_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateBio({
      themePreset: preset.id,
      headerLayout: preset.headerLayout,
      socialsPosition: preset.socialsPosition,
      bgColor: preset.bgColor,
      surfaceColor: preset.surfaceColor,
      textColor: preset.textColor,
      mutedColor: preset.mutedColor,
      accentColor: preset.accentColor,
      buttonTextColor: preset.buttonTextColor || preset.textColor,
      titleFont: preset.titleFont,
      bodyFont: preset.bodyFont,
      buttonStyle: preset.buttonStyle,
      showNumbers: preset.showNumbers,
      alignment: preset.alignment,
      imageEffect: preset.imageEffect
    });
  };

  const handleAddLink = () => {
    if (!bio) return;
    const newItem: BioLinkItem = {
      id: `lnk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label: 'NOVO LINK',
      subtitle: '',
      url: 'https://',
      type: 'url',
      icon: 'link',
      active: true
    };
    updateBio({ links: [...bio.links, newItem] });
    setExpandedLinkId(newItem.id);
  };

  const handleUpdateLink = (id: string, patch: Partial<BioLinkItem>) => {
    if (!bio) return;
    updateBio({
      links: bio.links.map((item) => (item.id === id ? { ...item, ...patch } : item))
    });
  };

  const handleMoveLink = (index: number, direction: -1 | 1) => {
    if (!bio) return;
    const target = index + direction;
    if (target < 0 || target >= bio.links.length) return;
    const next = [...bio.links];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateBio({ links: next });
  };

  const handleDeleteLink = (id: string) => {
    if (!bio) return;
    updateBio({ links: bio.links.filter((l) => l.id !== id) });
    if (expandedLinkId === id) setExpandedLinkId(null);
  };

  const handleAddCard = (kind: BioMediaCardKind) => {
    if (!bio) return;
    const newCard: BioMediaCard = {
      id: `crd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      title: '',
      subtitle: '',
      mediaUrl: '',
      thumbnailUrl: '',
      linkUrl: '',
      aspectRatio: kind === 'video' ? '16:9' : '4:3',
      active: true,
      ...(kind === 'image'
        ? {
            showTextOverlay: true,
            textPosition: 'bottom-left' as BioImageCardTextPosition,
            overlayStyle: 'gradient' as BioImageCardOverlayStyle,
            overlayOpacity: 0.78,
            textFont: '',
            textColor: '#FFFFFF',
            textSize: 'md' as BioImageCardTextSize,
            textUppercase: false,
            buttonStyle: 'icon_glass' as BioImageCardButtonStyle,
            buttonLabel: 'Acessar'
          }
        : {})
    };
    updateBio({ cards: [...(bio.cards || []), newCard] });
    setExpandedCardId(newCard.id);
  };

  const handleUpdateCard = (id: string, patch: Partial<BioMediaCard>) => {
    if (!bio) return;
    updateBio({
      cards: (bio.cards || []).map((c) => (c.id === id ? { ...c, ...patch } : c))
    });
  };

  const handleMoveCard = (index: number, direction: -1 | 1) => {
    if (!bio) return;
    const list = bio.cards || [];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateBio({ cards: next });
  };

  const handleDeleteCard = (id: string) => {
    if (!bio) return;
    const targetCard = (bio.cards || []).find((c) => c.id === id);
    if (targetCard) {
      deleteTransientUrlsIfUnused([targetCard.mediaUrl, targetCard.thumbnailUrl]);
    }
    updateBio({ cards: (bio.cards || []).filter((c) => c.id !== id) });
    if (expandedCardId === id) setExpandedCardId(null);
  };

  const handleUploadCardMedia = async (
    cardId: string,
    file: File | undefined,
    mode: 'media' | 'thumbnail'
  ) => {
    if (!file || !bio) return;
    setUploadingCardId(cardId);
    setCardUploadProgress(5);
    setSaveFeedback(null);
    const existingCard = (bio.cards || []).find((c) => c.id === cardId);

    try {
      const isVid = mode === 'media' && isVideoFile(file);

      if (isVid) {
        let extractedThumbUrl = '';
        const thumbResult = await extractVideoThumbnail(file);
        if (thumbResult.thumbnailFile) {
          try {
            const thumbForm = new FormData();
            thumbForm.append('file', thumbResult.thumbnailFile);
            thumbForm.append('folder', 'link-bio/thumbs');
            thumbForm.append('ownerId', ownerId);
            const thumbData = await uploadFileWithProgress('/api/upload', thumbForm);
            extractedThumbUrl = thumbData?.url || thumbData?.fileUrl || '';
            if (extractedThumbUrl && extractedThumbUrl.includes('/uploads/')) {
              sessionUploadedUrlsRef.current.add(extractedThumbUrl.split('?')[0].split('#')[0].trim());
            }
          } catch {}
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', 'link-bio/videos');
        formData.append('ownerId', ownerId);

        const data = await uploadFileWithProgress('/api/upload', formData, (pct) => {
          setCardUploadProgress(pct);
        });
        const uploadedUrl = data.url || data.fileUrl;
        if (uploadedUrl) {
          if (uploadedUrl.includes('/uploads/')) {
            sessionUploadedUrlsRef.current.add(uploadedUrl.split('?')[0].split('#')[0].trim());
          }
          deleteTransientUrlsIfUnused([
            existingCard?.mediaUrl !== uploadedUrl ? existingCard?.mediaUrl : undefined,
            extractedThumbUrl && existingCard?.thumbnailUrl !== extractedThumbUrl
              ? existingCard?.thumbnailUrl
              : undefined
          ]);
          handleUpdateCard(cardId, {
            kind: 'video',
            mediaUrl: uploadedUrl,
            ...(extractedThumbUrl ? { thumbnailUrl: extractedThumbUrl } : {})
          });
        }
      } else {
        const optimized = await convertToWebP(file, {
          quality: 0.9,
          maxDimension: 2000
        });
        const formData = new FormData();
        formData.append('file', optimized);
        formData.append('folder', 'link-bio/cards');
        formData.append('ownerId', ownerId);

        const data = await uploadFileWithProgress('/api/upload', formData, (pct) => {
          setCardUploadProgress(pct);
        });
        const uploadedUrl = data.url || data.fileUrl;
        if (uploadedUrl) {
          if (uploadedUrl.includes('/uploads/')) {
            sessionUploadedUrlsRef.current.add(uploadedUrl.split('?')[0].split('#')[0].trim());
          }
          if (mode === 'thumbnail') {
            if (existingCard?.thumbnailUrl && existingCard.thumbnailUrl !== uploadedUrl) {
              deleteTransientUrlsIfUnused([existingCard.thumbnailUrl]);
            }
            handleUpdateCard(cardId, { thumbnailUrl: uploadedUrl });
          } else {
            if (existingCard?.mediaUrl && existingCard.mediaUrl !== uploadedUrl) {
              deleteTransientUrlsIfUnused([existingCard.mediaUrl]);
            }
            handleUpdateCard(cardId, { kind: 'image', mediaUrl: uploadedUrl });
          }
        }
      }
    } catch (err: any) {
      console.error('Card media upload error:', err);
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Erro ao enviar mídia do card. Tente novamente.'
      });
    } finally {
      setUploadingCardId(null);
      setCardUploadProgress(0);
    }
  };

  const handleAddSocial = () => {
    if (!bio) return;
    const used = new Set(bio.socials.map((s) => s.platform));
    const nextPlatform =
      SOCIAL_PLATFORM_OPTIONS.find((p) => !used.has(p.value))?.value || 'instagram';
    const newSocial: BioSocialItem = {
      id: `soc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      platform: nextPlatform,
      url: '',
      active: true
    };
    updateBio({ socials: [...bio.socials, newSocial] });
  };

  const handleUpdateSocial = (id: string, patch: Partial<BioSocialItem>) => {
    if (!bio) return;
    updateBio({
      socials: bio.socials.map((s) => (s.id === id ? { ...s, ...patch } : s))
    });
  };

  const handleDeleteSocial = (id: string) => {
    if (!bio) return;
    updateBio({ socials: bio.socials.filter((s) => s.id !== id) });
  };

  if (isLoading || !bio) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#D05634]" />
        <p className="text-sm font-medium">Preparando seu editor de Link na Bio...</p>
      </div>
    );
  }

  const publicUrl = getPublicBioUrl(bio.slug);
  const viewsCount = Number(bio.viewsCount || 0);
  const totalClicks = Number(bio.totalClicks || 0);
  const ctr = viewsCount > 0 ? Math.min(100, Math.round((totalClicks / viewsCount) * 100)) : 0;

  return (
    <div className="min-h-[calc(100vh-73px)] bg-[#F7F7F8] dark:bg-zinc-950 flex flex-col">
      {/* Top Studio Bar */}
      <div className="bg-white dark:bg-zinc-900 border-b border-gray-200/80 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-[1520px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white tracking-tight">
                  Link na Bio
                </h1>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    bio.published
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                      : 'bg-gray-100 text-gray-600 border border-gray-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                  }`}
                >
                  {bio.published ? 'Publicado' : 'Rascunho'}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                Personalize sua página de links para Instagram, WhatsApp e redes sociais.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            {/* Inline Slug Input */}
            <div className="flex items-center border-b border-gray-300 dark:border-zinc-700 px-1 py-1 text-xs focus-within:border-[#D05634]">
              <span className="text-gray-400 dark:text-zinc-500 select-none font-mono">/bio/</span>
              <input
                type="text"
                value={bio.slug}
                onChange={(e) => updateBio({ slug: sanitizeSlug(e.target.value) })}
                placeholder="seu-estudio"
                className="bg-transparent text-gray-900 dark:text-white font-semibold font-mono outline-none w-28 sm:w-40"
              />
            </div>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-gray-600 dark:text-zinc-300 hover:text-[#D05634] bg-transparent transition-colors cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 dark:text-emerald-400">Link Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Link</span>
                </>
              )}
            </button>

            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-gray-600 dark:text-zinc-300 hover:text-[#D05634] bg-transparent transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Abrir Página</span>
            </a>

            <button
              type="button"
              onClick={() => updateBio({ published: !bio.published })}
              className={`inline-flex items-center gap-1.5 py-1 text-xs font-semibold bg-transparent transition-colors cursor-pointer ${
                bio.published
                  ? 'text-emerald-700 dark:text-emerald-400 hover:text-[#D05634]'
                  : 'text-amber-700 dark:text-amber-400 hover:text-[#D05634]'
              }`}
              title={bio.published ? 'Ocultar página pública' : 'Publicar página'}
            >
              {bio.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{bio.published ? 'Online' : 'Offline'}</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 py-1 border-b-2 border-[#D05634] text-[#D05634] hover:text-[#a84225] disabled:opacity-50 bg-transparent text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{hasUnsavedChanges ? 'Salvar Alterações' : 'Salvo'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {saveFeedback && (
          <div className="max-w-[1520px] mx-auto mt-3">
            <div
              className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold ${
                saveFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {saveFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                )}
                <span>{saveFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveFeedback(null)}
                className="opacity-60 hover:opacity-100 bg-transparent cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 max-w-[1520px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Mobile & Tablet Portrait Switcher: Editar vs Preview */}
        <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl shadow-xs">
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mobilePane === 'editor'
                ? 'bg-[#D05634] text-white shadow-xs'
                : 'text-gray-600 dark:text-zinc-400'
            }`}
          >
            Editar Página
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mobilePane === 'preview'
                ? 'bg-[#D05634] text-white shadow-xs'
                : 'text-gray-600 dark:text-zinc-400'
            }`}
          >
            Ver Preview
          </button>
        </div>

        {/* LEFT COLUMN: Editor Controls */}
        <div className={`${mobilePane === 'editor' ? 'flex' : 'hidden'} lg:flex lg:col-span-6 xl:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200/80 dark:border-zinc-800 shadow-xs overflow-hidden flex-col`}>
          {/* Editor Sub-tabs (Text-only navigation, zero button backgrounds) */}
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 px-4 sm:px-6 gap-2 overflow-x-auto">
            {[
              { id: 'links', label: 'Links', icon: Link2 },
              { id: 'cards', label: 'Cards', icon: Film },
              { id: 'perfil', label: 'Perfil', icon: UserIcon },
              { id: 'aparencia', label: 'Aparência', icon: Palette },
              { id: 'compartilhar', label: 'Divulgar', icon: Share2 }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeEditorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveEditorTab(tab.id as any)}
                  className={`inline-flex items-center justify-center gap-1.5 py-3.5 px-1 border-b-2 text-[11.5px] font-bold bg-transparent transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Body */}
          <div className="p-5 sm:p-6 space-y-5 max-h-[calc(100vh-225px)] overflow-y-auto">
            {/* TAB 1: LINKS */}
            {activeEditorTab === 'links' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                      Seus Botões & Links ({bio.links.length})
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      Clique em um item para expandir e editar.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="inline-flex items-center gap-1 py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Link
                  </button>
                </div>

                {bio.links.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 rounded-2xl p-8 text-center">
                    <Link2 className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">
                      Nenhum link adicionado
                    </p>
                    <p className="text-xs text-gray-500 mt-1 mb-4">
                      Crie botões para WhatsApp, portfólio, orçamento e galeria de clientes.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddLink}
                      className="text-[#D05634] text-xs font-bold hover:underline bg-transparent cursor-pointer"
                    >
                      + Criar Primeiro Link
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                    {bio.links.map((item, idx) => {
                      const isExpanded = expandedLinkId === item.id;
                      const num = String(idx + 1).padStart(2, '0');
                      return (
                        <div
                          key={item.id}
                          className={`transition-opacity ${item.active ? '' : 'opacity-60'}`}
                        >
                          {/* Row Header */}
                          <div className="flex items-center justify-between gap-2 py-3">
                            <button
                              type="button"
                              onClick={() => setExpandedLinkId(isExpanded ? null : item.id)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left bg-transparent cursor-pointer"
                            >
                              <span className="text-[11px] font-mono font-bold text-gray-400 tabular-nums w-5 shrink-0">
                                {num}
                              </span>
                              <span className="text-gray-500 dark:text-zinc-400 flex items-center justify-center shrink-0">
                                {renderBioLinkIcon(item.icon, 'w-4 h-4')}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-gray-900 dark:text-white truncate uppercase tracking-wide">
                                  {item.label || 'Sem título'}
                                </p>
                                <p className="text-[11px] text-gray-400 truncate">
                                  {item.type === 'whatsapp'
                                    ? item.whatsappPhone
                                      ? `WhatsApp • ${item.whatsappPhone}`
                                      : item.url
                                    : item.url || 'Defina o endereço...'}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              {typeof item.clicks === 'number' && item.clicks > 0 && (
                                <span
                                  className="text-[10px] font-semibold text-gray-500 bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md tabular-nums mr-1"
                                  title="Cliques registrados"
                                >
                                  {item.clicks}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleMoveLink(idx, -1)}
                                disabled={idx === 0}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                                title="Mover para cima"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveLink(idx, 1)}
                                disabled={idx === bio.links.length - 1}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                                title="Mover para baixo"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLink(item.id, { active: !item.active })}
                                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                                  item.active
                                    ? 'text-emerald-600 hover:bg-emerald-50'
                                    : 'text-gray-400 hover:bg-gray-100'
                                }`}
                                title={item.active ? 'Ocultar link' : 'Ativar link'}
                              >
                                {item.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLink(item.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Remover link"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Fields */}
                          {isExpanded && (
                            <div className="px-4 pb-4 pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-3.5">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    Título do Botão
                                  </label>
                                  <input
                                    type="text"
                                    value={item.label}
                                    onChange={(e) => handleUpdateLink(item.id, { label: e.target.value })}
                                    placeholder="Ex: RESERVE SUA DATA"
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    Subtítulo (opcional)
                                  </label>
                                  <input
                                    type="text"
                                    value={item.subtitle || ''}
                                    onChange={(e) => handleUpdateLink(item.id, { subtitle: e.target.value })}
                                    placeholder="Ex: Agenda aberta 2026"
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    Tipo de Destino
                                  </label>
                                  <select
                                    value={item.type}
                                    onChange={(e) => {
                                      const nextType = e.target.value as BioLinkType;
                                      const iconAuto: Partial<BioLinkItem> =
                                        nextType === 'whatsapp'
                                          ? { icon: 'whatsapp' }
                                          : nextType === 'portfolio'
                                            ? { icon: 'camera' }
                                            : nextType === 'blog'
                                              ? { icon: 'newspaper' }
                                              : nextType === 'portal'
                                                ? { icon: 'users' }
                                                : nextType === 'orcamento'
                                                  ? { icon: 'briefcase' }
                                                  : nextType === 'email'
                                                    ? { icon: 'mail' }
                                                    : {};
                                      handleUpdateLink(item.id, { type: nextType, ...iconAuto });
                                    }}
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  >
                                    {LINK_TYPE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    Ícone
                                  </label>
                                  <select
                                    value={item.icon}
                                    onChange={(e) =>
                                      handleUpdateLink(item.id, { icon: e.target.value as BioLinkIcon })
                                    }
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  >
                                    {LINK_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              {item.type === 'whatsapp' ? (
                                <div className="space-y-2.5 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40">
                                  <div>
                                    <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                                      Número do WhatsApp (com DDI + DDD)
                                    </label>
                                    <input
                                      type="text"
                                      value={item.whatsappPhone || ''}
                                      onChange={(e) =>
                                        handleUpdateLink(item.id, { whatsappPhone: e.target.value })
                                      }
                                      placeholder="5511999999999"
                                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800 text-xs text-gray-900 dark:text-white outline-none focus:border-emerald-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                                      Mensagem automática (opcional)
                                    </label>
                                    <input
                                      type="text"
                                      value={item.whatsappMessage || ''}
                                      onChange={(e) =>
                                        handleUpdateLink(item.id, { whatsappMessage: e.target.value })
                                      }
                                      placeholder="Olá! Vim pelo Instagram e gostaria de um orçamento."
                                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800 text-xs text-gray-900 dark:text-white outline-none focus:border-emerald-500"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    {item.type === 'email'
                                      ? 'Endereço de E-mail'
                                      : item.type === 'phone'
                                        ? 'Número de Telefone'
                                        : 'URL de Destino'}
                                  </label>
                                  <input
                                    type="text"
                                    value={item.url}
                                    onChange={(e) => handleUpdateLink(item.id, { url: e.target.value })}
                                    placeholder={
                                      item.type === 'email'
                                        ? 'contato@seuestudio.com.br'
                                        : item.type === 'phone'
                                          ? '+55 11 99999-9999'
                                          : 'https://seusite.com.br'
                                    }
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CARDS DE VÍDEO & IMAGEM */}
            {activeEditorTab === 'cards' && (
              <div className="space-y-4">
                <AccordionSection
                  title="Frase de Destaque"
                  summary={bio.tagline ? bio.tagline : 'Opcional • Exibida acima dos cards'}
                  isOpen={Boolean(openSections['cards_tagline'])}
                  onToggle={() => toggleSection('cards_tagline')}
                >
                  <input
                    type="text"
                    value={bio.tagline || ''}
                    onChange={(e) => updateBio({ tagline: e.target.value })}
                    placeholder="Ex: Mais do que assistir. Sentir novamente."
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                  />
                </AccordionSection>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                      Cards de Vídeo e Imagem ({(bio.cards || []).length})
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      Clique em um card para expandir e editar.
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleAddCard('video')}
                      className="inline-flex items-center gap-1 py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <Video className="w-3.5 h-3.5" />
                      + Vídeo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddCard('image')}
                      className="inline-flex items-center gap-1 py-1 text-gray-700 dark:text-zinc-200 hover:text-[#D05634] bg-transparent text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      + Imagem
                    </button>
                  </div>
                </div>

                {(bio.cards || []).length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 rounded-2xl p-8 text-center">
                    <Film className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">
                      Nenhum card adicionado ainda
                    </p>
                    <p className="text-xs text-gray-500 mt-1 mb-4">
                      Mostre trailers do YouTube/Vimeo, vídeos diretos ou banners fotográficos clicáveis no seu Link na Bio.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-5">
                      <button
                        type="button"
                        onClick={() => handleAddCard('video')}
                        className="text-[#D05634] text-xs font-bold hover:underline bg-transparent cursor-pointer"
                      >
                        + Adicionar Card de Vídeo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddCard('image')}
                        className="text-gray-700 dark:text-zinc-200 text-xs font-bold hover:text-[#D05634] bg-transparent cursor-pointer"
                      >
                        + Adicionar Card de Imagem
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                    {(bio.cards || []).map((card, idx) => {
                      const isExpanded = expandedCardId === card.id;
                      const isUploading = uploadingCardId === card.id;
                      const embed = card.kind === 'video' ? parseExternalVideoEmbed(card.mediaUrl) : null;
                      return (
                        <div
                          key={card.id}
                          className={`transition-opacity ${card.active ? '' : 'opacity-60'}`}
                        >
                          {/* Row Header */}
                          <div className="flex items-center justify-between gap-2 py-3">
                            <button
                              type="button"
                              onClick={() => setExpandedCardId(isExpanded ? null : card.id)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left bg-transparent cursor-pointer"
                            >
                              <span className="w-10 h-8 rounded-md bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 flex items-center justify-center shrink-0 overflow-hidden">
                                {card.kind === 'image' && card.mediaUrl ? (
                                  <img
                                    src={card.mediaUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : card.kind === 'video' && (card.thumbnailUrl || embed?.posterUrl) ? (
                                  <img
                                    src={card.thumbnailUrl || embed?.posterUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : card.kind === 'video' ? (
                                  <Video className="w-4 h-4" />
                                ) : (
                                  <ImageIcon className="w-4 h-4" />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                                  {card.title?.trim() ||
                                    (card.kind === 'video' ? 'Card de Vídeo' : 'Card de Imagem')}
                                </p>
                                <p className="text-[11px] text-gray-400 truncate">
                                  {card.kind === 'video'
                                    ? embed
                                      ? `${embed.provider === 'youtube' ? 'YouTube' : 'Vimeo'} • ${card.aspectRatio || '16:9'}`
                                      : card.mediaUrl
                                        ? `Vídeo direto • ${card.aspectRatio || '16:9'}`
                                        : 'Clique para colar link ou enviar vídeo'
                                    : card.mediaUrl
                                      ? `Imagem • ${card.aspectRatio || '4:3'}`
                                      : 'Clique para enviar foto ou colar URL'}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveCard(idx, -1)}
                                disabled={idx === 0}
                                className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 bg-transparent cursor-pointer"
                                title="Mover para cima"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveCard(idx, 1)}
                                disabled={idx === (bio.cards || []).length - 1}
                                className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 bg-transparent cursor-pointer"
                                title="Mover para baixo"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateCard(card.id, { active: !card.active })}
                                className={`p-1.5 bg-transparent cursor-pointer transition-colors ${
                                  card.active
                                    ? 'text-emerald-600'
                                    : 'text-gray-400'
                                }`}
                                title={card.active ? 'Ocultar card' : 'Ativar card'}
                              >
                                {card.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCard(card.id)}
                                className="p-1.5 text-gray-400 hover:text-red-600 bg-transparent cursor-pointer"
                                title="Remover card"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Card Editor */}
                          {isExpanded && (
                            <div className="pb-4 pt-2 space-y-3.5">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                    Tipo de Mídia
                                  </label>
                                  <div className="flex items-center gap-4">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateCard(card.id, { kind: 'video' })}
                                      className={`inline-flex items-center gap-1 py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer ${
                                        card.kind === 'video'
                                          ? 'border-[#D05634] text-[#D05634]'
                                          : 'border-transparent text-gray-500 hover:text-gray-900'
                                      }`}
                                    >
                                      <Video className="w-3.5 h-3.5" /> Vídeo
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateCard(card.id, { kind: 'image' })}
                                      className={`inline-flex items-center gap-1 py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer ${
                                        card.kind === 'image'
                                          ? 'border-[#D05634] text-[#D05634]'
                                          : 'border-transparent text-gray-500 hover:text-gray-900'
                                      }`}
                                    >
                                      <ImageIcon className="w-3.5 h-3.5" /> Imagem
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                    Proporção do Card
                                  </label>
                                  <select
                                    value={card.aspectRatio || (card.kind === 'video' ? '16:9' : '4:3')}
                                    onChange={(e) =>
                                      handleUpdateCard(card.id, {
                                        aspectRatio: e.target.value as BioMediaCardAspect
                                      })
                                    }
                                    className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                  >
                                    <option value="16:9">16:9 (Widescreen Cinema)</option>
                                    <option value="4:3">4:3 (Editorial Clássico)</option>
                                    <option value="1:1">1:1 (Quadrado)</option>
                                    <option value="4:5">4:5 (Vertical / Retrato)</option>
                                  </select>
                                </div>
                              </div>

                              {card.kind === 'video' ? (
                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                      Link do YouTube, Vimeo ou URL do Vídeo
                                    </label>
                                    <input
                                      type="text"
                                      value={card.mediaUrl}
                                      onChange={(e) =>
                                        handleUpdateCard(card.id, { mediaUrl: e.target.value })
                                      }
                                      placeholder="https://youtu.be/... ou https://vimeo.com/..."
                                      className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                    />
                                    {embed && (
                                      <p className="text-[11px] text-emerald-600 font-medium mt-1">
                                        Player {embed.provider === 'youtube' ? 'YouTube' : 'Vimeo'} incorporado automaticamente.
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-5">
                                    <label className="inline-flex items-center gap-1.5 py-1 text-[#D05634] hover:underline text-xs font-bold bg-transparent cursor-pointer">
                                      {isUploading ? (
                                        <>
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          <span>Enviando {cardUploadProgress}%</span>
                                        </>
                                      ) : (
                                        <>
                                          <Upload className="w-3.5 h-3.5" />
                                          <span>Enviar Vídeo (MP4/MOV)</span>
                                        </>
                                      )}
                                      <input
                                        type="file"
                                        accept="video/*,.mp4,.mov,.webm,.m4v,.mkv,.avi"
                                        className="hidden"
                                        disabled={isUploading}
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          e.target.value = '';
                                          handleUploadCardMedia(card.id, f, 'media');
                                        }}
                                      />
                                    </label>

                                    {!embed && (
                                      <label className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-gray-600 dark:text-zinc-300 hover:text-[#D05634] bg-transparent cursor-pointer">
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        <span>
                                          {card.thumbnailUrl ? 'Trocar Capa' : 'Enviar Capa (Opcional)'}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          disabled={isUploading}
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            e.target.value = '';
                                            handleUploadCardMedia(card.id, f, 'thumbnail');
                                          }}
                                        />
                                      </label>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                      Imagem do Card (Upload ou URL)
                                    </label>
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="text"
                                        value={card.mediaUrl}
                                        onChange={(e) =>
                                          handleUpdateCard(card.id, { mediaUrl: e.target.value })
                                        }
                                        placeholder="https://... ou envie ao lado"
                                        className="flex-1 px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                      />
                                      <label className="inline-flex items-center gap-1.5 py-1 text-[#D05634] hover:underline text-xs font-bold bg-transparent cursor-pointer shrink-0">
                                        {isUploading ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <Upload className="w-3.5 h-3.5" />
                                        )}
                                        <span>{isUploading ? `${cardUploadProgress}%` : 'Enviar'}</span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          disabled={isUploading}
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            e.target.value = '';
                                            handleUploadCardMedia(card.id, f, 'media');
                                          }}
                                        />
                                      </label>
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                      Link ao Clicar na Imagem (opcional)
                                    </label>
                                    <input
                                      type="text"
                                      value={card.linkUrl || ''}
                                      onChange={(e) =>
                                        handleUpdateCard(card.id, { linkUrl: e.target.value })
                                      }
                                      placeholder="Ex: https://seusite.com/galeria (deixe vazio para ampliar ao clicar)"
                                      className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                    />
                                  </div>
                                </div>
                              )}

                              {card.kind === 'video' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                      Título / Legenda (opcional)
                                    </label>
                                    <input
                                      type="text"
                                      value={card.title || ''}
                                      onChange={(e) =>
                                        handleUpdateCard(card.id, { title: e.target.value })
                                      }
                                      placeholder="Ex: Teaser Casamento Serra Gaúcha"
                                      className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                      Subtítulo (opcional)
                                    </label>
                                    <input
                                      type="text"
                                      value={card.subtitle || ''}
                                      onChange={(e) =>
                                        handleUpdateCard(card.id, { subtitle: e.target.value })
                                      }
                                      placeholder="Ex: Wedding Cinema 2026"
                                      className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-4 pt-2 border-t border-gray-100 dark:border-zinc-800">
                                  {/* 1. Texto embutido na imagem */}
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-3">
                                      <div>
                                        <p className="text-[11px] font-bold text-gray-700 dark:text-zinc-200">
                                          Texto embutido na imagem
                                        </p>
                                        <p className="text-[10.5px] text-gray-400">
                                          Exibe título e legenda diretamente sobre a foto.
                                        </p>
                                      </div>
                                      <button
                                        type="button"
                                        role="switch"
                                        aria-checked={card.showTextOverlay !== false}
                                        onClick={() =>
                                          handleUpdateCard(card.id, {
                                            showTextOverlay: card.showTextOverlay === false
                                          })
                                        }
                                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                          card.showTextOverlay !== false
                                            ? 'bg-[#D05634]'
                                            : 'bg-gray-300 dark:bg-zinc-700'
                                        }`}
                                      >
                                        <span
                                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                            card.showTextOverlay !== false
                                              ? 'translate-x-4.5'
                                              : 'translate-x-1'
                                          }`}
                                        />
                                      </button>
                                    </div>

                                    {card.showTextOverlay !== false && (
                                      <div className="space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                              Título na Imagem
                                            </label>
                                            <input
                                              type="text"
                                              value={card.title || ''}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, { title: e.target.value })
                                              }
                                              placeholder="Ex: Falar no WhatsApp"
                                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                            />
                                          </div>
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                              Subtítulo (opcional)
                                            </label>
                                            <input
                                              type="text"
                                              value={card.subtitle || ''}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, { subtitle: e.target.value })
                                              }
                                              placeholder="Ex: Solicite seu orçamento"
                                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                            />
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                              Fonte do Texto
                                            </label>
                                            <select
                                              value={card.textFont || ''}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, { textFont: e.target.value })
                                              }
                                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                            >
                                              <option value="">Padrão do tema ({bio.titleFont})</option>
                                              {BIO_FONT_OPTIONS.map((font) => (
                                                <option key={font} value={font}>
                                                  {font}
                                                </option>
                                              ))}
                                            </select>
                                          </div>

                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                              Estilo do Fundo / Leitura
                                            </label>
                                            <select
                                              value={card.overlayStyle || 'gradient'}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, {
                                                  overlayStyle: e.target.value as BioImageCardOverlayStyle
                                                })
                                              }
                                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                            >
                                              <option value="gradient">Degradê suave</option>
                                              <option value="full_dark">Escurecido uniforme</option>
                                              <option value="glass_box">Caixa fosca (Glass)</option>
                                              <option value="solid_bar">Faixa sólida</option>
                                              <option value="none">Sem fundo (texto limpo)</option>
                                            </select>
                                          </div>
                                        </div>

                                        <div>
                                          <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                            Posição na Imagem
                                          </label>
                                          <div className="flex flex-wrap gap-1.5">
                                            {(
                                              [
                                                { id: 'bottom-left', label: 'Inf. Esq.' },
                                                { id: 'bottom-center', label: 'Inf. Centro' },
                                                { id: 'center', label: 'Centro' },
                                                { id: 'top-left', label: 'Topo Esq.' },
                                                { id: 'top-center', label: 'Topo Centro' }
                                              ] as { id: BioImageCardTextPosition; label: string }[]
                                            ).map((pos) => {
                                              const selected = (card.textPosition || 'bottom-left') === pos.id;
                                              return (
                                                <button
                                                  key={pos.id}
                                                  type="button"
                                                  onClick={() =>
                                                    handleUpdateCard(card.id, { textPosition: pos.id })
                                                  }
                                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                    selected
                                                      ? 'bg-[#D05634] text-white'
                                                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                                                  }`}
                                                >
                                                  {pos.label}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                              Tamanho
                                            </label>
                                            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-gray-100 dark:bg-zinc-800">
                                              {(
                                                [
                                                  { id: 'sm', label: 'P' },
                                                  { id: 'md', label: 'M' },
                                                  { id: 'lg', label: 'G' }
                                                ] as { id: BioImageCardTextSize; label: string }[]
                                              ).map((sz) => {
                                                const activeSz = (card.textSize || 'md') === sz.id;
                                                return (
                                                  <button
                                                    key={sz.id}
                                                    type="button"
                                                    onClick={() =>
                                                      handleUpdateCard(card.id, { textSize: sz.id })
                                                    }
                                                    className={`flex-1 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                                      activeSz
                                                        ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-xs'
                                                        : 'text-gray-500 dark:text-zinc-400 hover:text-gray-800'
                                                    }`}
                                                  >
                                                    {sz.label}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>

                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                              Estilo
                                            </label>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleUpdateCard(card.id, {
                                                  textUppercase: !card.textUppercase
                                                })
                                              }
                                              className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                                card.textUppercase
                                                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634]'
                                                  : 'border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                                              }`}
                                            >
                                              {card.textUppercase ? 'MAIÚSCULAS' : 'Normal (Aa)'}
                                            </button>
                                          </div>

                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                              Cor do Texto
                                            </label>
                                            <div className="flex items-center gap-2">
                                              <input
                                                type="color"
                                                value={card.textColor || '#FFFFFF'}
                                                onChange={(e) =>
                                                  handleUpdateCard(card.id, {
                                                    textColor: e.target.value
                                                  })
                                                }
                                                className="w-8 h-7 rounded-md border border-gray-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                                              />
                                              <div className="flex items-center gap-1">
                                                {['#FFFFFF', '#F5EFE6', '#111827'].map((swatch) => (
                                                  <button
                                                    key={swatch}
                                                    type="button"
                                                    onClick={() =>
                                                      handleUpdateCard(card.id, { textColor: swatch })
                                                    }
                                                    className="w-5 h-5 rounded-full border border-gray-300 dark:border-zinc-600 cursor-pointer shrink-0"
                                                    style={{ backgroundColor: swatch }}
                                                    title={`Cor ${swatch}`}
                                                  />
                                                ))}
                                              </div>
                                            </div>
                                          </div>
                                        </div>

                                        {(card.overlayStyle || 'gradient') !== 'none' && (
                                          <div>
                                            <div className="flex items-center justify-between mb-1">
                                              <label className="text-[11px] font-bold text-gray-600 dark:text-zinc-300">
                                                Intensidade do Fundo
                                              </label>
                                              <span className="text-[11px] font-mono text-gray-500 tabular-nums">
                                                {Math.round(
                                                  (typeof card.overlayOpacity === 'number'
                                                    ? card.overlayOpacity
                                                    : 0.78) * 100
                                                )}
                                                %
                                              </span>
                                            </div>
                                            <input
                                              type="range"
                                              min={0}
                                              max={100}
                                              value={Math.round(
                                                (typeof card.overlayOpacity === 'number'
                                                  ? card.overlayOpacity
                                                  : 0.78) * 100
                                              )}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, {
                                                  overlayOpacity: Number(e.target.value) / 100
                                                })
                                              }
                                              className="w-full accent-[#D05634] cursor-pointer"
                                            />
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* 2. Botão exibido sobre a imagem */}
                                  <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-zinc-800">
                                    <div>
                                      <label className="block text-[11px] font-bold text-gray-700 dark:text-zinc-200 mb-1.5">
                                        Botão na Imagem
                                      </label>
                                      <div className="flex flex-wrap gap-1.5">
                                        {(
                                          [
                                            { id: 'icon_glass', label: 'Seta Fosca' },
                                            { id: 'icon_solid', label: 'Seta Sólida' },
                                            { id: 'icon_outline', label: 'Seta Borda' },
                                            { id: 'pill_glass', label: 'Botão Fosco' },
                                            { id: 'pill_solid', label: 'Botão Sólido' },
                                            { id: 'pill_outline', label: 'Botão Borda' },
                                            { id: 'none', label: 'Sem Botão' }
                                          ] as { id: BioImageCardButtonStyle; label: string }[]
                                        ).map((opt) => {
                                          const isBtnSelected =
                                            (card.buttonStyle || 'icon_glass') === opt.id;
                                          return (
                                            <button
                                              key={opt.id}
                                              type="button"
                                              onClick={() =>
                                                handleUpdateCard(card.id, { buttonStyle: opt.id })
                                              }
                                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                isBtnSelected
                                                  ? 'bg-[#D05634] text-white'
                                                  : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                                              }`}
                                            >
                                              {opt.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {(card.buttonStyle || 'icon_glass') !== 'none' && (
                                      <div className="space-y-3">
                                        {((card.buttonStyle || 'icon_glass') === 'pill_glass' ||
                                          (card.buttonStyle || 'icon_glass') === 'pill_solid' ||
                                          (card.buttonStyle || 'icon_glass') === 'pill_outline') && (
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                                              Texto do Botão
                                            </label>
                                            <input
                                              type="text"
                                              value={card.buttonLabel ?? ''}
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, {
                                                  buttonLabel: e.target.value
                                                })
                                              }
                                              placeholder="Ex: Acessar, Falar no WhatsApp, Ver Galeria"
                                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                                            />
                                          </div>
                                        )}

                                        {card.showTextOverlay === false && (
                                          <div>
                                            <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                                              Posição do Botão na Imagem
                                            </label>
                                            <div className="flex flex-wrap gap-1.5">
                                              {(
                                                [
                                                  { id: 'bottom-left', label: 'Inf. Dir.' },
                                                  { id: 'bottom-center', label: 'Inf. Centro' },
                                                  { id: 'center', label: 'Centro' },
                                                  { id: 'top-left', label: 'Topo Dir.' },
                                                  { id: 'top-center', label: 'Topo Centro' }
                                                ] as { id: BioImageCardTextPosition; label: string }[]
                                              ).map((pos) => {
                                                const selected =
                                                  (card.textPosition || 'bottom-left') === pos.id;
                                                return (
                                                  <button
                                                    key={pos.id}
                                                    type="button"
                                                    onClick={() =>
                                                      handleUpdateCard(card.id, {
                                                        textPosition: pos.id
                                                      })
                                                    }
                                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                      selected
                                                        ? 'bg-[#D05634] text-white'
                                                        : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                                                    }`}
                                                  >
                                                    {pos.label}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-4">
                                          {!(card.buttonStyle || 'icon_glass').includes('outline') && (
                                            <div className="flex items-center gap-2">
                                              <label className="text-[11px] font-bold text-gray-600 dark:text-zinc-300">
                                                Fundo:
                                              </label>
                                              <input
                                                type="color"
                                                value={
                                                  card.buttonBgColor ||
                                                  ((card.buttonStyle || 'icon_glass').includes('solid')
                                                    ? '#FFFFFF'
                                                    : '#111827')
                                                }
                                                onChange={(e) =>
                                                  handleUpdateCard(card.id, {
                                                    buttonBgColor: e.target.value
                                                  })
                                                }
                                                className="w-7 h-7 rounded-md border border-gray-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0.5"
                                              />
                                            </div>
                                          )}

                                          <div className="flex items-center gap-2">
                                            <label className="text-[11px] font-bold text-gray-600 dark:text-zinc-300">
                                              Texto / Ícone:
                                            </label>
                                            <input
                                              type="color"
                                              value={
                                                card.buttonTextColor ||
                                                ((card.buttonStyle || 'icon_glass').includes('solid')
                                                  ? '#111827'
                                                  : '#FFFFFF')
                                              }
                                              onChange={(e) =>
                                                handleUpdateCard(card.id, {
                                                  buttonTextColor: e.target.value
                                                })
                                              }
                                              className="w-7 h-7 rounded-md border border-gray-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0.5"
                                            />
                                          </div>

                                          {(card.buttonBgColor || card.buttonTextColor) && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleUpdateCard(card.id, {
                                                  buttonBgColor: '',
                                                  buttonTextColor: ''
                                                })
                                              }
                                              className="text-[11px] font-semibold text-[#D05634] hover:underline bg-transparent cursor-pointer"
                                            >
                                              Resetar cores
                                            </button>
                                          )}
                                        </div>

                                        {!card.linkUrl?.trim() && (
                                          <p className="text-[10.5px] text-amber-600 dark:text-amber-400">
                                            Preencha o campo "Link ao Clicar na Imagem" acima para ativar o clique do botão.
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PERFIL & REDES (All accordions collapsed on entry) */}
            {activeEditorTab === 'perfil' && (
              <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                <AccordionSection
                  title="Foto de Perfil / Logotipo"
                  summary={bio.avatarUrl ? 'Foto configurada' : 'Enviar foto ou logotipo'}
                  isOpen={Boolean(openSections['perfil_avatar'])}
                  onToggle={() => toggleSection('perfil_avatar')}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full overflow-hidden border border-gray-200 dark:border-zinc-700 bg-gray-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center">
                      {bio.avatarUrl ? (
                        <img
                          src={bio.avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                          style={{ objectPosition: bio.avatarPosition || '50% 15%' }}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <UserIcon className="w-7 h-7 text-gray-400" />
                      )}
                    </div>
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-4">
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadImage(e.target.files?.[0], 'avatar')}
                        />
                        <button
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={uploadingField === 'avatar'}
                          className="inline-flex items-center gap-1.5 py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold transition-colors cursor-pointer"
                        >
                          {uploadingField === 'avatar' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          Enviar Foto
                        </button>
                        {bio.avatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTransientUrlsIfUnused([bio.avatarUrl]);
                              updateBio({ avatarUrl: '' });
                            }}
                            className="py-1 text-xs font-semibold text-gray-500 hover:text-red-600 bg-transparent cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={bio.avatarSize}
                          onChange={(e) => updateBio({ avatarSize: e.target.value as any })}
                          className="px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[11px] font-medium text-gray-700 dark:text-zinc-200 outline-none"
                        >
                          <option value="sm">Tamanho: Compacto</option>
                          <option value="md">Tamanho: Médio</option>
                          <option value="lg">Tamanho: Editorial (Grande)</option>
                        </select>
                        <select
                          value={bio.avatarPosition || '50% 15%'}
                          onChange={(e) => updateBio({ avatarPosition: e.target.value })}
                          className="px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[11px] font-medium text-gray-700 dark:text-zinc-200 outline-none"
                        >
                          <option value="50% 15%">Enquadramento: Rosto (Topo)</option>
                          <option value="50% 50%">Enquadramento: Centro</option>
                          <option value="50% 85%">Enquadramento: Inferior</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </AccordionSection>

                <AccordionSection
                  title="Textos & Apresentação"
                  summary={bio.displayName || 'Nome, especialidade e bio'}
                  isOpen={Boolean(openSections['perfil_texts'])}
                  onToggle={() => toggleSection('perfil_texts')}
                >
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                        Especialidade / Subtítulo Superior (Eyebrow)
                      </label>
                      <input
                        type="text"
                        value={bio.eyebrow || ''}
                        onChange={(e) => updateBio({ eyebrow: e.target.value })}
                        placeholder="Ex: WEDDING • DIREÇÃO EDITORIAL"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                        Nome da Empresa / Fotógrafo
                      </label>
                      <input
                        type="text"
                        value={bio.displayName}
                        onChange={(e) => updateBio({ displayName: e.target.value })}
                        placeholder="Ex: ATELIER LUMINA FOTOGRAFIA"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                        Descrição / Bio Curta
                      </label>
                      <textarea
                        rows={3}
                        value={bio.bioText}
                        onChange={(e) => updateBio({ bioText: e.target.value })}
                        placeholder="Conte em poucas palavras o que sua marca oferece..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634] resize-none"
                      />
                    </div>
                  </div>
                </AccordionSection>

                <AccordionSection
                  title="Capa Superior (Foto ou Vídeo + Posição)"
                  summary={
                    bio.coverBannerUrl
                      ? isVideoUrl(bio.coverBannerUrl)
                        ? 'Vídeo configurado na capa'
                        : 'Imagem configurada na capa'
                      : 'Opcional • Tela cheia no desktop'
                  }
                  isOpen={Boolean(openSections['perfil_cover'])}
                  onToggle={() => toggleSection('perfil_cover')}
                >
                  <div className="space-y-3">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*,video/*,.mp4,.mov,.webm,.m4v"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadImage(f, 'cover');
                      }}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] text-gray-500">
                        Envie foto ou vídeo MP4/MOV para o topo em tela cheia.
                      </span>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => coverInputRef.current?.click()}
                          disabled={uploadingField === 'cover'}
                          className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-[#D05634] hover:underline bg-transparent cursor-pointer"
                        >
                          {uploadingField === 'cover' ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{fieldUploadProgress}%</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{bio.coverBannerUrl ? 'Trocar Capa' : 'Enviar Foto ou Vídeo'}</span>
                            </>
                          )}
                        </button>
                        {bio.coverBannerUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTransientUrlsIfUnused([bio.coverBannerUrl]);
                              updateBio({ coverBannerUrl: '' });
                            }}
                            className="py-1 text-xs font-semibold text-gray-400 hover:text-red-600 bg-transparent cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                    </div>

                    {bio.coverBannerUrl && (
                      <FocalPositionControl
                        label="Posição da Capa Superior"
                        mediaUrl={bio.coverBannerUrl}
                        isVideo={isVideoUrl(bio.coverBannerUrl)}
                        posX={typeof bio.coverPositionX === 'number' ? bio.coverPositionX : 50}
                        posY={typeof bio.coverPositionY === 'number' ? bio.coverPositionY : 50}
                        onChange={(x, y) => updateBio({ coverPositionX: x, coverPositionY: y })}
                      />
                    )}
                  </div>
                </AccordionSection>

                <AccordionSection
                  title={`Redes Sociais (${bio.socials.length})`}
                  summary="Ícones exibidos abaixo da bio ou dos links"
                  isOpen={Boolean(openSections['perfil_socials'])}
                  onToggle={() => toggleSection('perfil_socials')}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-gray-500">
                        Configure seus canais oficiais.
                      </span>
                      <button
                        type="button"
                        onClick={handleAddSocial}
                        className="inline-flex items-center gap-1 py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Adicionar Rede
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {bio.socials.map((soc) => {
                        const meta = SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === soc.platform);
                        return (
                          <div
                            key={soc.id}
                            className="flex items-center gap-2 py-1.5 border-b border-gray-100 dark:border-zinc-800 last:border-b-0"
                          >
                            <span className="text-gray-500 shrink-0">
                              {renderBioSocialIcon(soc.platform, 'w-4 h-4')}
                            </span>
                            <select
                              value={soc.platform}
                              onChange={(e) =>
                                handleUpdateSocial(soc.id, {
                                  platform: e.target.value as BioSocialPlatform
                                })
                              }
                              className="bg-transparent border-b border-gray-200 dark:border-zinc-700 px-1 py-1 text-[11px] font-semibold text-gray-700 dark:text-zinc-200 outline-none shrink-0"
                            >
                              {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                                <option key={p.value} value={p.value}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={soc.url}
                              onChange={(e) => handleUpdateSocial(soc.id, { url: e.target.value })}
                              placeholder={meta?.placeholder || 'https://...'}
                              className="flex-1 min-w-0 bg-transparent border-b border-gray-200 dark:border-zinc-700 px-1.5 py-1 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteSocial(soc.id)}
                              className="p-1 text-gray-400 hover:text-red-600 bg-transparent cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </AccordionSection>

                <AccordionSection
                  title="Selo de Rodapé"
                  summary={bio.showFooterCredit ? bio.footerCreditText || 'Ativo' : 'Oculto'}
                  isOpen={Boolean(openSections['perfil_footer'])}
                  onToggle={() => toggleSection('perfil_footer')}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">
                        Exibir Selo de Rodapé Discreto
                      </span>
                      <button
                        type="button"
                        onClick={() => updateBio({ showFooterCredit: !bio.showFooterCredit })}
                        className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                          bio.showFooterCredit ? 'bg-[#D05634]' : 'bg-gray-300 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                            bio.showFooterCredit ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                    {bio.showFooterCredit && (
                      <input
                        type="text"
                        value={bio.footerCreditText || ''}
                        onChange={(e) => updateBio({ footerCreditText: e.target.value })}
                        placeholder="Criado com Frame+"
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-[#D05634]"
                      />
                    )}
                  </div>
                </AccordionSection>
              </div>
            )}

            {/* TAB 4: APARÊNCIA & TEMA (Text-only menus, zero button backgrounds, all collapsed on entry) */}
            {activeEditorTab === 'aparencia' && (
              <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                {/* 1. Theme Presets */}
                <AccordionSection
                  title="Temas Prontos"
                  summary={BIO_THEME_PRESETS.find((p) => p.id === bio.themePreset)?.name || 'Personalizado'}
                  isOpen={Boolean(openSections['ap_themes'])}
                  onToggle={() => toggleSection('ap_themes')}
                >
                  <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                    {BIO_THEME_PRESETS.map((preset) => {
                      const selected = bio.themePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyPreset(preset.id)}
                          className="w-full flex items-center justify-between gap-3 py-2.5 text-left bg-transparent transition-colors cursor-pointer group"
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-bold transition-colors ${
                                selected
                                  ? 'text-[#D05634]'
                                  : 'text-gray-900 dark:text-white group-hover:text-[#D05634]'
                              }`}
                            >
                              {preset.name}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-snug truncate">
                              {preset.subtitle}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1">
                              <span
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: preset.bgColor }}
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: preset.textColor }}
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: preset.accentColor }}
                              />
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-[#D05634]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </AccordionSection>

                {/* 2. Header & Cover Media + Position */}
                <AccordionSection
                  title="Cabeçalho & Capa Superior"
                  summary={
                    (bio.headerLayout || 'classic') === 'curved-cover'
                      ? 'Capa Curva'
                      : 'Clássico'
                  }
                  isOpen={Boolean(openSections['ap_header'])}
                  onToggle={() => toggleSection('ap_header')}
                >
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                          Formato do Cabeçalho
                        </span>
                        <div className="flex items-center gap-4">
                          {(
                            [
                              { id: 'classic', label: 'Clássico' },
                              { id: 'curved-cover', label: 'Capa Curva' }
                            ] as { id: BioHeaderLayout; label: string }[]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateBio({ headerLayout: opt.id })}
                              className={`inline-flex items-center gap-1 py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer transition-colors ${
                                (bio.headerLayout || 'classic') === opt.id
                                  ? 'border-[#D05634] text-[#D05634]'
                                  : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                              }`}
                            >
                              <LayoutTemplate className="w-3.5 h-3.5" /> {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                          Posição das Redes Sociais
                        </span>
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => updateBio({ socialsPosition: 'top' })}
                            className={`py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer transition-colors ${
                              (bio.socialsPosition ||
                                (bio.headerLayout === 'curved-cover' ? 'top' : 'bottom')) === 'top'
                                ? 'border-[#D05634] text-[#D05634]'
                                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                            }`}
                          >
                            Abaixo da Bio
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBio({ socialsPosition: 'bottom' })}
                            className={`py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer transition-colors ${
                              (bio.socialsPosition ||
                                (bio.headerLayout === 'curved-cover' ? 'top' : 'bottom')) === 'bottom'
                                ? 'border-[#D05634] text-[#D05634]'
                                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                            }`}
                          >
                            Abaixo dos Links
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-gray-900 dark:text-white">
                            Mídia da Capa Superior (Foto ou Vídeo)
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {bio.coverBannerUrl
                              ? isVideoUrl(bio.coverBannerUrl)
                                ? 'Vídeo na capa em tela cheia'
                                : 'Imagem na capa em tela cheia'
                              : 'Envie foto ou vídeo MP4/MOV para o topo'}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="inline-flex items-center gap-1.5 py-1 text-[#D05634] hover:underline text-xs font-bold bg-transparent cursor-pointer shrink-0">
                            {uploadingField === 'cover' ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>{fieldUploadProgress}%</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>{bio.coverBannerUrl ? 'Trocar Capa' : 'Enviar Capa'}</span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/*,video/*,.mp4,.mov,.webm,.m4v"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                handleUploadImage(f, 'cover');
                              }}
                            />
                          </label>
                          {bio.coverBannerUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                deleteTransientUrlsIfUnused([bio.coverBannerUrl]);
                                updateBio({ coverBannerUrl: '' });
                              }}
                              className="py-1 text-xs font-semibold text-gray-400 hover:text-red-600 bg-transparent cursor-pointer"
                            >
                              Remover
                            </button>
                          )}
                        </div>
                      </div>

                      {bio.coverBannerUrl && (
                        <FocalPositionControl
                          label="Posição da Capa Superior"
                          mediaUrl={bio.coverBannerUrl}
                          isVideo={isVideoUrl(bio.coverBannerUrl)}
                          posX={typeof bio.coverPositionX === 'number' ? bio.coverPositionX : 50}
                          posY={typeof bio.coverPositionY === 'number' ? bio.coverPositionY : 50}
                          onChange={(x, y) => updateBio({ coverPositionX: x, coverPositionY: y })}
                        />
                      )}
                    </div>
                  </div>
                </AccordionSection>

                {/* 3. Full-bleed Background Photo or Video + Autoplay, Sound & Position */}
                <AccordionSection
                  title="Fundo da Página (Foto ou Vídeo + Posição)"
                  summary={
                    bio.bgVideoUrl
                      ? 'Vídeo de fundo em tela cheia'
                      : bio.bgImageUrl
                        ? 'Imagem de fundo em tela cheia'
                        : 'Cor sólida padrão'
                  }
                  isOpen={Boolean(openSections['ap_background'])}
                  onToggle={() => toggleSection('ap_background')}
                >
                  <div className="space-y-4">
                    <input
                      ref={bgInputRef}
                      type="file"
                      accept="image/*,video/*,.mp4,.mov,.webm,.m4v"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadImage(f, 'bg');
                      }}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-zinc-200 block">
                          Mídia de Fundo em Tela Inteira
                        </span>
                        <span className="text-[11px] text-gray-500">
                          Aceita imagem ou vídeo (MP4, MOV, WebM) enviado direto para o Cloudflare.
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => bgInputRef.current?.click()}
                          disabled={uploadingField === 'bg'}
                          className="inline-flex items-center gap-1.5 py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold cursor-pointer"
                        >
                          {uploadingField === 'bg' ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Enviando {fieldUploadProgress}%</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {bio.bgVideoUrl || bio.bgImageUrl
                                  ? 'Enviar Foto ou Vídeo'
                                  : 'Enviar Foto ou Vídeo'}
                              </span>
                            </>
                          )}
                        </button>

                        {bio.bgVideoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTransientUrlsIfUnused([bio.bgVideoUrl]);
                              updateBio({ bgVideoUrl: '' });
                            }}
                            className="py-1 text-xs font-semibold text-gray-400 hover:text-red-600 bg-transparent cursor-pointer"
                          >
                            Remover vídeo
                          </button>
                        )}

                        {bio.bgImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTransientUrlsIfUnused([bio.bgImageUrl]);
                              updateBio({ bgImageUrl: '' });
                            }}
                            className="py-1 text-xs font-semibold text-gray-400 hover:text-red-600 bg-transparent cursor-pointer"
                          >
                            Remover imagem
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Video Background Playback & Audio Options */}
                    {(bio.bgVideoUrl || isVideoUrl(bio.bgImageUrl) || isVideoUrl(bio.coverBannerUrl)) && (
                      <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-zinc-800">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <span className="text-xs font-bold text-gray-800 dark:text-zinc-200 block">
                              Autoplay automático do vídeo
                            </span>
                            <span className="text-[11px] text-gray-500">
                              Reproduz automaticamente em loop contínuo ao abrir a página.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateBio({ bgVideoAutoplay: bio.bgVideoAutoplay === false })
                            }
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              bio.bgVideoAutoplay !== false
                                ? 'bg-[#D05634]'
                                : 'bg-gray-300 dark:bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                                bio.bgVideoAutoplay !== false ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-start gap-2">
                            {bio.bgVideoSoundEnabled ? (
                              <Volume2 className="w-4 h-4 text-[#D05634] mt-0.5 shrink-0" />
                            ) : (
                              <VolumeX className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                            )}
                            <div>
                              <span className="text-xs font-bold text-gray-800 dark:text-zinc-200 block">
                                Volume ligado opcional
                              </span>
                              <span className="text-[11px] text-gray-500">
                                Inicia com áudio ativo quando permitido e exibe botão de som para o visitante ligar/desligar.
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateBio({ bgVideoSoundEnabled: !bio.bgVideoSoundEnabled })
                            }
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              bio.bgVideoSoundEnabled
                                ? 'bg-[#D05634]'
                                : 'bg-gray-300 dark:bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                                bio.bgVideoSoundEnabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Interactive Focal Position Control for Background */}
                    {(bio.bgVideoUrl || bio.bgImageUrl) && (
                      <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-zinc-800">
                        <FocalPositionControl
                          label="Posição da Mídia de Fundo"
                          mediaUrl={bio.bgVideoUrl || bio.bgImageUrl || ''}
                          isVideo={Boolean(bio.bgVideoUrl || isVideoUrl(bio.bgImageUrl))}
                          posX={typeof bio.bgPositionX === 'number' ? bio.bgPositionX : 50}
                          posY={typeof bio.bgPositionY === 'number' ? bio.bgPositionY : 50}
                          onChange={(x, y) => updateBio({ bgPositionX: x, bgPositionY: y })}
                        />

                        <div>
                          <div className="flex justify-between text-[11px] text-gray-500 mb-1">
                            <span>Opacidade da camada de leitura</span>
                            <span className="font-mono font-bold">
                              {Math.round((bio.bgImageOverlayOpacity ?? 0.72) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={0.95}
                            step={0.02}
                            value={bio.bgImageOverlayOpacity ?? 0.72}
                            onChange={(e) =>
                              updateBio({ bgImageOverlayOpacity: Number(e.target.value) })
                            }
                            className="w-full accent-[#D05634]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </AccordionSection>

                {/* 4. Buttons, Alignment & Effects */}
                <AccordionSection
                  title="Botões, Alinhamento & Efeitos"
                  summary={`${
                    bio.buttonStyle === 'line'
                      ? 'Linha Minimalista'
                      : bio.buttonStyle === 'cinema_soft'
                        ? 'Cinema Suave'
                        : bio.buttonStyle === 'minimal_outline'
                          ? 'Contorno Fino'
                          : bio.buttonStyle === 'soft_surface'
                            ? 'Superfície Suave'
                            : 'Botão Sólido'
                  } • ${bio.alignment === 'center' ? 'Centro' : 'Esquerda'}`}
                  isOpen={Boolean(openSections['ap_buttons'])}
                  onToggle={() => toggleSection('ap_buttons')}
                >
                  <div className="space-y-4">
                    <div>
                      <span className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                        Estilo dos Botões
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        {(
                          [
                            { id: 'line', label: 'Linha Minimalista' },
                            { id: 'cinema_soft', label: 'Cinema Suave' },
                            { id: 'minimal_outline', label: 'Contorno Fino' },
                            { id: 'soft_surface', label: 'Superfície Suave' },
                            { id: 'solid', label: 'Botão Sólido' }
                          ] as { id: BioButtonStyle; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateBio({ buttonStyle: opt.id })}
                            className={`py-1 border-b-2 text-xs font-semibold bg-transparent transition-colors cursor-pointer ${
                              bio.buttonStyle === opt.id
                                ? 'border-[#D05634] text-[#D05634]'
                                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                          Alinhamento do Topo
                        </span>
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => updateBio({ alignment: 'left' })}
                            className={`inline-flex items-center gap-1.5 py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer ${
                              bio.alignment === 'left'
                                ? 'border-[#D05634] text-[#D05634]'
                                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                            }`}
                          >
                            <AlignLeft className="w-3.5 h-3.5" /> Esquerda
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBio({ alignment: 'center' })}
                            className={`inline-flex items-center gap-1.5 py-1 border-b-2 text-xs font-semibold bg-transparent cursor-pointer ${
                              bio.alignment === 'center'
                                ? 'border-[#D05634] text-[#D05634]'
                                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                            }`}
                          >
                            <AlignCenter className="w-3.5 h-3.5" /> Centro
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1.5">
                          Efeito na Foto
                        </label>
                        <select
                          value={bio.imageEffect}
                          onChange={(e) =>
                            updateBio({ imageEffect: e.target.value as BioImageEffect })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none"
                        >
                          <option value="soft_zoom">Zoom Suave</option>
                          <option value="bw_to_color">P&amp;B → Colorido</option>
                          <option value="elevate">Elevação Editorial</option>
                          <option value="none">Sem Efeito</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between py-1">
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-zinc-200 block">
                          Numeração Editorial (01, 02, 03...)
                        </span>
                        <span className="text-[11px] text-gray-500">
                          Exibe o índice alinhado à direita de cada botão.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateBio({ showNumbers: !bio.showNumbers })}
                        className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                          bio.showNumbers ? 'bg-[#D05634]' : 'bg-gray-300 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                            bio.showNumbers ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </AccordionSection>

                {/* 5. Typography */}
                <AccordionSection
                  title="Tipografia"
                  summary={`${bio.titleFont} / ${bio.bodyFont}`}
                  isOpen={Boolean(openSections['ap_fonts'])}
                  onToggle={() => toggleSection('ap_fonts')}
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                        Fonte de Título
                      </label>
                      <select
                        value={bio.titleFont}
                        onChange={(e) => updateBio({ titleFont: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none"
                      >
                        {BIO_FONT_OPTIONS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-300 mb-1">
                        Fonte de Texto
                      </label>
                      <select
                        value={bio.bodyFont}
                        onChange={(e) => updateBio({ bodyFont: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none"
                      >
                        {BIO_FONT_OPTIONS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </AccordionSection>

                {/* 6. Custom Color Palette */}
                <AccordionSection
                  title="Paleta de Cores"
                  summary={`${bio.bgColor} • ${bio.textColor} • ${bio.accentColor}`}
                  isOpen={Boolean(openSections['ap_colors'])}
                  onToggle={() => toggleSection('ap_colors')}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {(
                      [
                        { key: 'bgColor', label: 'Fundo' },
                        { key: 'surfaceColor', label: 'Botões / Superfície' },
                        { key: 'textColor', label: 'Texto Principal' },
                        { key: 'buttonTextColor', label: 'Texto do Botão' },
                        { key: 'mutedColor', label: 'Texto Suave' },
                        { key: 'accentColor', label: 'Ícones / Destaque' }
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center gap-2 py-1 cursor-pointer"
                      >
                        <input
                          type="color"
                          value={(bio[item.key] as string) || bio.textColor || '#FFFFFF'}
                          onChange={(e) => updateBio({ [item.key]: e.target.value })}
                          className="w-6 h-6 rounded-md border border-black/10 cursor-pointer bg-transparent p-0 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold text-gray-700 dark:text-zinc-200 truncate">
                            {item.label}
                          </span>
                          <span className="block text-[10px] font-mono text-gray-400 uppercase">
                            {(bio[item.key] as string) || bio.textColor}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </AccordionSection>
              </div>
            )}

            {/* TAB 5: COMPARTILHAR & MÉTRICAS */}
            {activeEditorTab === 'compartilhar' && (
              <div className="space-y-5">
                <div className="pb-4 border-b border-gray-100 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#D05634] uppercase tracking-wider">
                      Seu Link para Bio do Instagram
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border-b border-gray-200 dark:border-zinc-700 pb-2">
                    <input
                      type="text"
                      readOnly
                      value={publicUrl}
                      className="flex-1 bg-transparent text-xs font-mono text-gray-800 dark:text-zinc-200 outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="py-1 text-[#D05634] hover:underline bg-transparent text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUrl ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-600 dark:text-zinc-400 leading-relaxed">
                    Cole este endereço no campo <strong>Site / Links</strong> do seu perfil no Instagram, TikTok, YouTube e na mensagem automática do WhatsApp Business.
                  </p>
                </div>

                {/* Metrics Summary */}
                <div className="grid grid-cols-3 gap-4 py-2 border-b border-gray-100 dark:border-zinc-800">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1">
                      <Eye className="w-3.5 h-3.5" /> Visitas
                    </div>
                    <div className="text-xl font-bold text-gray-900 dark:text-white tabular-nums">
                      {viewsCount}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1">
                      <MousePointerClick className="w-3.5 h-3.5" /> Cliques
                    </div>
                    <div className="text-xl font-bold text-gray-900 dark:text-white tabular-nums">
                      {totalClicks}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1">
                      <BarChart3 className="w-3.5 h-3.5" /> Taxa
                    </div>
                    <div className="text-xl font-bold text-gray-900 dark:text-white tabular-nums">
                      {ctr}%
                    </div>
                  </div>
                </div>

                {/* Per-link breakdown */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider">
                    Desempenho por Botão
                  </h3>
                  <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                    {bio.links.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-mono text-gray-400 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-gray-800 dark:text-zinc-200 truncate">
                            {item.label}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-gray-600 dark:text-zinc-400 tabular-nums shrink-0">
                          {Number(item.clicks || 0)} cliques
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Mobile / Desktop Preview */}
        <div className={`${mobilePane === 'preview' ? 'flex' : 'hidden'} lg:flex lg:col-span-6 xl:col-span-7 flex-col items-center`}>
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase tracking-wider">
                Pré-visualização
              </span>
            </div>

            <div className="inline-flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 py-1 border-b-2 text-xs font-bold bg-transparent transition-colors cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'border-[#D05634] text-[#D05634]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Celular
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 py-1 border-b-2 text-xs font-bold bg-transparent transition-colors cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'border-[#D05634] text-[#D05634]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> Desktop
              </button>
            </div>
          </div>

          {previewDevice === 'mobile' ? (
            <div className="w-full max-w-[404px] bg-zinc-900 rounded-[44px] p-3 shadow-2xl border border-zinc-800">
              <div className="w-28 h-5 bg-zinc-900 rounded-b-2xl mx-auto -mb-2 relative z-20" />
              <div className="theme-preview-isolation w-full h-[560px] sm:h-[700px] rounded-[34px] overflow-y-auto overflow-x-hidden bg-white shadow-inner">
                <BioPageCanvas data={bio} isPreview />
              </div>
            </div>
          ) : (
            <div className="w-full bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-gray-100/90 dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="flex-1 bg-white dark:bg-zinc-900 rounded-lg px-3 py-1 text-[11px] font-mono text-gray-500 truncate">
                  {publicUrl}
                </div>
              </div>
              <div className="theme-preview-isolation h-[520px] sm:h-[680px] overflow-y-auto">
                <BioPageCanvas data={bio} isPreview />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
