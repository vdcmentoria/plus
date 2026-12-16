import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Camera,
  Newspaper,
  Users,
  Briefcase,
  Calendar,
  Globe,
  Heart,
  Mail,
  MapPin,
  Sparkles,
  Video,
  ShoppingBag,
  Link2,
  Instagram,
  Youtube,
  Linkedin,
  Facebook,
  ArrowUpRight,
  Phone,
  MessageCircle,
  Loader2,
  AlertCircle,
  Play,
  X,
  Image as ImageIcon,
  Volume2,
  VolumeX
} from 'lucide-react';
import { isVideoUrl } from '../utils/videoUtils';

export type BioLinkType =
  | 'whatsapp'
  | 'portfolio'
  | 'blog'
  | 'portal'
  | 'orcamento'
  | 'url'
  | 'email'
  | 'phone';

export type BioLinkIcon =
  | 'whatsapp'
  | 'camera'
  | 'newspaper'
  | 'users'
  | 'briefcase'
  | 'calendar'
  | 'globe'
  | 'heart'
  | 'mail'
  | 'map-pin'
  | 'sparkles'
  | 'video'
  | 'shopping-bag'
  | 'link';

export interface BioLinkItem {
  id: string;
  label: string;
  subtitle?: string;
  url: string;
  type: BioLinkType;
  icon: BioLinkIcon;
  active: boolean;
  clicks?: number;
  whatsappPhone?: string;
  whatsappMessage?: string;
}

export type BioSocialPlatform =
  | 'instagram'
  | 'whatsapp'
  | 'website'
  | 'youtube'
  | 'tiktok'
  | 'facebook'
  | 'pinterest'
  | 'linkedin'
  | 'email';

export interface BioSocialItem {
  id: string;
  platform: BioSocialPlatform;
  url: string;
  active: boolean;
}

export type BioButtonStyle =
  | 'line'
  | 'minimal_outline'
  | 'soft_surface'
  | 'solid'
  | 'cinema_soft';
export type BioHeaderLayout = 'classic' | 'curved-cover';
export type BioImageEffect = 'soft_zoom' | 'bw_to_color' | 'elevate' | 'none';
export type BioThemePresetId =
  | 'clean-editorial'
  | 'noir-studio'
  | 'fine-art-sand'
  | 'terracota-autoral'
  | 'cinema-editorial';

export type BioMediaCardKind = 'video' | 'image';
export type BioMediaCardAspect = '16:9' | '4:3' | '1:1' | '4:5';
export type BioImageCardTextPosition =
  | 'bottom-left'
  | 'bottom-center'
  | 'center'
  | 'top-left'
  | 'top-center';
export type BioImageCardOverlayStyle =
  | 'gradient'
  | 'full_dark'
  | 'glass_box'
  | 'solid_bar'
  | 'none';
export type BioImageCardButtonStyle =
  | 'icon_glass'
  | 'icon_solid'
  | 'icon_outline'
  | 'pill_glass'
  | 'pill_solid'
  | 'pill_outline'
  | 'none';
export type BioImageCardTextSize = 'sm' | 'md' | 'lg';

export interface BioMediaCard {
  id: string;
  kind: BioMediaCardKind;
  title?: string;
  subtitle?: string;
  mediaUrl: string;
  thumbnailUrl?: string;
  linkUrl?: string;
  aspectRatio?: BioMediaCardAspect;
  active: boolean;
  // Personalização de texto embutido na imagem
  showTextOverlay?: boolean;
  textPosition?: BioImageCardTextPosition;
  overlayStyle?: BioImageCardOverlayStyle;
  overlayOpacity?: number;
  textFont?: string;
  textColor?: string;
  textSize?: BioImageCardTextSize;
  textUppercase?: boolean;
  // Personalização do botão sobre a imagem
  buttonStyle?: BioImageCardButtonStyle;
  buttonLabel?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
}

export interface BioPageData {
  id?: string;
  ownerId: string;
  slug: string;
  published: boolean;
  themePreset: BioThemePresetId;
  headerLayout?: BioHeaderLayout;
  socialsPosition?: 'top' | 'bottom';
  displayName: string;
  eyebrow?: string;
  bioText: string;
  tagline?: string;
  avatarUrl: string;
  avatarSize: 'sm' | 'md' | 'lg';
  avatarPosition: string;
  coverBannerUrl?: string;
  coverPositionX?: number;
  coverPositionY?: number;
  bgImageUrl?: string;
  bgVideoUrl?: string;
  bgPositionX?: number;
  bgPositionY?: number;
  bgVideoAutoplay?: boolean;
  bgVideoSoundEnabled?: boolean;
  bgImageOverlayOpacity?: number;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  buttonTextColor?: string;
  titleFont: string;
  bodyFont: string;
  buttonStyle: BioButtonStyle;
  showNumbers: boolean;
  alignment: 'left' | 'center';
  imageEffect: BioImageEffect;
  showFooterCredit: boolean;
  footerCreditText?: string;
  links: BioLinkItem[];
  socials: BioSocialItem[];
  cards?: BioMediaCard[];
  viewsCount?: number;
  totalClicks?: number;
  updatedAt?: string;
}

export interface BioThemePreset {
  id: BioThemePresetId;
  name: string;
  subtitle: string;
  headerLayout: BioHeaderLayout;
  socialsPosition: 'top' | 'bottom';
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  buttonTextColor?: string;
  titleFont: string;
  bodyFont: string;
  buttonStyle: BioButtonStyle;
  showNumbers: boolean;
  alignment: 'left' | 'center';
  imageEffect: BioImageEffect;
}

export const BIO_THEME_PRESETS: BioThemePreset[] = [
  {
    id: 'clean-editorial',
    name: 'Clean Editorial',
    subtitle: 'Padrão minimalista • Linhas numeradas 01–05',
    headerLayout: 'classic',
    socialsPosition: 'bottom',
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
    imageEffect: 'soft_zoom'
  },
  {
    id: 'cinema-editorial',
    name: 'Cinema Editorial',
    subtitle: 'Capa curva • Botões centralizados & cards de vídeo',
    headerLayout: 'curved-cover',
    socialsPosition: 'top',
    bgColor: '#F9F9F9',
    surfaceColor: '#E0E0E3',
    textColor: '#14564E',
    mutedColor: '#3C6E67',
    accentColor: '#14564E',
    buttonTextColor: '#755D27',
    titleFont: 'Cinzel',
    bodyFont: 'Roboto',
    buttonStyle: 'cinema_soft',
    showNumbers: false,
    alignment: 'center',
    imageEffect: 'soft_zoom'
  },
  {
    id: 'noir-studio',
    name: 'Noir Studio',
    subtitle: 'Editorial escuro • Contraste elegante',
    headerLayout: 'classic',
    socialsPosition: 'bottom',
    bgColor: '#0B0B0D',
    surfaceColor: '#151519',
    textColor: '#F9FAFB',
    mutedColor: '#9CA3AF',
    accentColor: '#D4AF37',
    buttonTextColor: '#F9FAFB',
    titleFont: 'Cormorant Garamond',
    bodyFont: 'Poppins',
    buttonStyle: 'line',
    showNumbers: true,
    alignment: 'center',
    imageEffect: 'bw_to_color'
  },
  {
    id: 'fine-art-sand',
    name: 'Fine Art Sand',
    subtitle: 'Areia quente • Cartões minimalistas',
    headerLayout: 'classic',
    socialsPosition: 'bottom',
    bgColor: '#F7F4EF',
    surfaceColor: '#EFEAE1',
    textColor: '#1C1917',
    mutedColor: '#78716C',
    accentColor: '#8C6B4F',
    buttonTextColor: '#1C1917',
    titleFont: 'Playfair Display',
    bodyFont: 'Plus Jakarta Sans',
    buttonStyle: 'minimal_outline',
    showNumbers: true,
    alignment: 'center',
    imageEffect: 'elevate'
  },
  {
    id: 'terracota-autoral',
    name: 'Terracota Autoral',
    subtitle: 'Estúdio contemporâneo • Destaque quente',
    headerLayout: 'classic',
    socialsPosition: 'bottom',
    bgColor: '#FFFBF8',
    surfaceColor: '#FFF0EB',
    textColor: '#1F1715',
    mutedColor: '#6B5E59',
    accentColor: '#D05634',
    buttonTextColor: '#1F1715',
    titleFont: 'Raleway',
    bodyFont: 'Poppins',
    buttonStyle: 'soft_surface',
    showNumbers: true,
    alignment: 'left',
    imageEffect: 'soft_zoom'
  }
];

export const BIO_FONT_OPTIONS = [
  'Cinzel',
  'Raleway',
  'Poppins',
  'Roboto',
  'Playfair Display',
  'Cormorant Garamond',
  'Bodoni Moda',
  'Lora',
  'Plus Jakarta Sans',
  'Outfit',
  'Manrope',
  'Oswald',
  'Lato',
  'Montserrat',
  'Inter',
  'DM Sans',
  'Great Vibes'
];

function WhatsAppSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

function TikTokSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function PinterestSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 19.5 11.5 11" />
      <path d="M10.5 14.5c.8.6 1.8.8 2.8.4 1.6-.6 2.5-2.4 2.1-4.2-.4-1.8-2-3-3.9-2.9-2 .1-3.5 1.8-3.5 3.8 0 .8.3 1.5.7 2" />
    </svg>
  );
}

export function renderBioLinkIcon(icon: BioLinkIcon, className = 'w-[18px] h-[18px]') {
  switch (icon) {
    case 'whatsapp':
      return <WhatsAppSvg className={className} />;
    case 'camera':
      return <Camera className={className} strokeWidth={1.65} />;
    case 'newspaper':
      return <Newspaper className={className} strokeWidth={1.65} />;
    case 'users':
      return <Users className={className} strokeWidth={1.65} />;
    case 'briefcase':
      return <Briefcase className={className} strokeWidth={1.65} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={1.65} />;
    case 'globe':
      return <Globe className={className} strokeWidth={1.65} />;
    case 'heart':
      return <Heart className={className} strokeWidth={1.65} />;
    case 'mail':
      return <Mail className={className} strokeWidth={1.65} />;
    case 'map-pin':
      return <MapPin className={className} strokeWidth={1.65} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.65} />;
    case 'video':
      return <Video className={className} strokeWidth={1.65} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} strokeWidth={1.65} />;
    case 'link':
    default:
      return <Link2 className={className} strokeWidth={1.65} />;
  }
}

export function renderBioSocialIcon(platform: BioSocialPlatform, className = 'w-5 h-5') {
  switch (platform) {
    case 'instagram':
      return <Instagram className={className} strokeWidth={1.7} />;
    case 'whatsapp':
      return <WhatsAppSvg className={className} />;
    case 'website':
      return <Globe className={className} strokeWidth={1.7} />;
    case 'youtube':
      return <Youtube className={className} strokeWidth={1.7} />;
    case 'tiktok':
      return <TikTokSvg className={className} />;
    case 'facebook':
      return <Facebook className={className} strokeWidth={1.7} />;
    case 'pinterest':
      return <PinterestSvg className={className} />;
    case 'linkedin':
      return <Linkedin className={className} strokeWidth={1.7} />;
    case 'email':
      return <Mail className={className} strokeWidth={1.7} />;
    default:
      return <MessageCircle className={className} strokeWidth={1.7} />;
  }
}

export function resolveBioLinkHref(item: BioLinkItem): string {
  if (item.type === 'whatsapp') {
    const cleanPhone = (item.whatsappPhone || '').replace(/\D/g, '');
    if (cleanPhone) {
      const msg = item.whatsappMessage?.trim();
      return `https://wa.me/${cleanPhone}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
    }
  }
  const raw = (item.url || '').trim();
  if (!raw) return '#';
  if (item.type === 'email') {
    return raw.startsWith('mailto:') ? raw : `mailto:${raw}`;
  }
  if (item.type === 'phone') {
    return raw.startsWith('tel:') ? raw : `tel:${raw.replace(/[^\d+]/g, '')}`;
  }
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(raw)) {
    return raw;
  }
  return `https://${raw}`;
}

export function resolveSocialHref(item: BioSocialItem): string {
  const raw = (item.url || '').trim();
  if (!raw) return '#';
  if (item.platform === 'email') {
    return raw.startsWith('mailto:') ? raw : `mailto:${raw}`;
  }
  if (item.platform === 'instagram' && !raw.includes('http') && !raw.includes('.')) {
    return `https://instagram.com/${raw.replace(/^@/, '')}`;
  }
  if (item.platform === 'tiktok' && !raw.includes('http') && !raw.includes('.')) {
    return `https://tiktok.com/@${raw.replace(/^@/, '')}`;
  }
  if (item.platform === 'whatsapp' && !raw.includes('http')) {
    const digits = raw.replace(/\D/g, '');
    if (digits) return `https://wa.me/${digits}`;
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) {
    return raw;
  }
  return `https://${raw}`;
}

function useGoogleFontLoader(fonts: string[]) {
  useEffect(() => {
    const unique = Array.from(new Set(fonts.filter(Boolean)));
    if (unique.length === 0) return;

    const id = 'frameplus-bio-google-fonts';
    const families = unique
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@300;400;500;600;700;800`)
      .join('&');
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;

    let linkEl = document.getElementById(id) as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = id;
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== href) {
      linkEl.href = href;
    }
  }, [fonts.join('|')]);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#101828').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(16, 24, 40, ${alpha})`;
}

export interface ExternalVideoEmbed {
  provider: 'youtube' | 'vimeo';
  videoId: string;
  embedUrl: string;
  posterUrl?: string;
}

export function parseExternalVideoEmbed(rawUrl?: string): ExternalVideoEmbed | null {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  // YouTube (youtu.be, watch?v=, embed/, shorts/)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    return {
      provider: 'youtube',
      videoId: id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      posterUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`
    };
  }

  // Vimeo (vimeo.com/123456 or player.vimeo.com/video/123456)
  const vimeoMatch = url.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d{6,12})/);
  if (vimeoMatch && vimeoMatch[1]) {
    const id = vimeoMatch[1];
    return {
      provider: 'vimeo',
      videoId: id,
      embedUrl: `https://player.vimeo.com/video/${id}`
    };
  }

  return null;
}

function getCardAspectClass(aspect?: BioMediaCardAspect): string {
  switch (aspect) {
    case '4:3':
      return 'aspect-[4/3]';
    case '1:1':
      return 'aspect-square';
    case '4:5':
      return 'aspect-[4/5]';
    case '16:9':
    default:
      return 'aspect-video';
  }
}

function resolveCardLinkHref(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const BioMediaCardItem: React.FC<{
  card: BioMediaCard;
  roundedClass: string;
  surfaceColor: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  titleFont: string;
  bodyFont: string;
  imageEffectClass: string;
  isPreview?: boolean;
  onOpenImageLightbox?: (card: BioMediaCard) => void;
}> = ({
  card,
  roundedClass,
  surfaceColor,
  borderColor,
  textColor,
  mutedColor,
  titleFont,
  bodyFont,
  imageEffectClass,
  isPreview,
  onOpenImageLightbox
}) => {
  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const [imgError, setImgError] = useState(false);
  const aspectClass = getCardAspectClass(card.aspectRatio);
  const embed = card.kind === 'video' ? parseExternalVideoEmbed(card.mediaUrl) : null;

  if (card.kind === 'video') {
    const hasVideoUrl = Boolean(card.mediaUrl && card.mediaUrl.trim());
    return (
      <div
        className={`w-full overflow-hidden ${roundedClass} shadow-xs transition-all duration-300`}
        style={{
          backgroundColor: '#0E0F12',
          border: `1px solid ${borderColor}`
        }}
      >
        <div className={`relative w-full ${aspectClass} bg-black`}>
          {!hasVideoUrl ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/60 px-4 text-center">
              <Video className="w-7 h-7 opacity-60" />
              <span className="text-xs font-medium">
                Cole um link do YouTube/Vimeo ou envie um vídeo
              </span>
            </div>
          ) : embed ? (
            <iframe
              loading="lazy"
              src={embed.embedUrl}
              title={card.title || 'Vídeo'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : isPlayingInline ? (
            <video
              src={card.mediaUrl}
              poster={card.thumbnailUrl || undefined}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-cover bg-black"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsPlayingInline(true)}
              className="group relative w-full h-full block cursor-pointer text-left"
              aria-label={card.title ? `Reproduzir ${card.title}` : 'Reproduzir vídeo'}
            >
              {card.thumbnailUrl && !imgError ? (
                <img
                  src={card.thumbnailUrl}
                  alt={card.title || 'Thumbnail do vídeo'}
                  onError={() => setImgError(true)}
                  className={`w-full h-full object-cover ${imageEffectClass}`}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <video
                  src={`${card.mediaUrl}#t=0.4`}
                  preload="metadata"
                  muted
                  playsInline
                  className="w-full h-full object-cover pointer-events-none"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15 transition-opacity group-hover:via-black/30" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="w-14 h-14 rounded-full bg-white/95 text-zinc-900 shadow-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </span>
              </span>
              {(card.title?.trim() || card.subtitle?.trim()) && (
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  {card.title?.trim() && (
                    <p className="text-sm font-semibold leading-snug drop-shadow-xs">
                      {card.title}
                    </p>
                  )}
                  {card.subtitle?.trim() && (
                    <p className="text-[11.5px] text-white/80 mt-0.5 line-clamp-1">
                      {card.subtitle}
                    </p>
                  )}
                </div>
              )}
            </button>
          )}
        </div>
        {(embed || isPlayingInline) && (card.title?.trim() || card.subtitle?.trim()) && (
          <div
            className="px-4 py-2.5 text-left"
            style={{ backgroundColor: surfaceColor }}
          >
            {card.title?.trim() && (
              <p className="text-xs font-semibold truncate" style={{ color: textColor }}>
                {card.title}
              </p>
            )}
            {card.subtitle?.trim() && (
              <p className="text-[11px] truncate mt-0.5" style={{ color: mutedColor }}>
                {card.subtitle}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  // Image Card
  const linkHref = resolveCardLinkHref(card.linkUrl);
  const showTextOverlay = card.showTextOverlay !== false;
  const hasOverlayText = showTextOverlay && Boolean(card.title?.trim() || card.subtitle?.trim());
  const textPosition: BioImageCardTextPosition = card.textPosition || 'bottom-left';
  const overlayStyle: BioImageCardOverlayStyle = card.overlayStyle || 'gradient';
  const overlayOpacity =
    typeof card.overlayOpacity === 'number'
      ? Math.min(1, Math.max(0, card.overlayOpacity))
      : 0.78;
  const customFontFamily = card.textFont?.trim()
    ? `"${card.textFont.trim()}", sans-serif`
    : `"${titleFont}", sans-serif`;
  const customSubFontFamily = card.textFont?.trim()
    ? `"${card.textFont.trim()}", sans-serif`
    : `"${bodyFont}", sans-serif`;
  const overlayTextColor = card.textColor?.trim() || '#FFFFFF';
  const overlaySubColor = hexToRgba(overlayTextColor, 0.84);
  const textSize: BioImageCardTextSize = card.textSize || 'md';
  const isUppercase = Boolean(card.textUppercase);

  const buttonStyle: BioImageCardButtonStyle = card.buttonStyle || 'icon_glass';
  const isPillButton =
    buttonStyle === 'pill_glass' || buttonStyle === 'pill_solid' || buttonStyle === 'pill_outline';
  const showButton =
    buttonStyle !== 'none' && (Boolean(linkHref) || (isPillButton && Boolean(card.buttonLabel?.trim())));
  const buttonLabelText = card.buttonLabel?.trim() || 'Acessar';

  const titleSizeClass =
    textSize === 'lg'
      ? 'text-lg sm:text-xl font-bold leading-tight'
      : textSize === 'sm'
        ? 'text-xs sm:text-[13px] font-semibold leading-snug'
        : 'text-sm sm:text-[15px] font-semibold leading-snug';
  const subtitleSizeClass =
    textSize === 'lg'
      ? 'text-xs sm:text-[13px] mt-1 line-clamp-2'
      : textSize === 'sm'
        ? 'text-[10.5px] mt-0.5 line-clamp-2'
        : 'text-[11.5px] mt-0.5 line-clamp-2';

  const isCenteredPos =
    textPosition === 'center' || textPosition === 'bottom-center' || textPosition === 'top-center';
  const isTopPos = textPosition === 'top-left' || textPosition === 'top-center';
  const isMiddlePos = textPosition === 'center';

  const containerJustifyClass = isMiddlePos
    ? 'justify-center'
    : isTopPos
      ? 'justify-start'
      : 'justify-end';

  const renderCardButton = () => {
    if (!showButton) return null;
    const isSolidBtn = buttonStyle === 'icon_solid' || buttonStyle === 'pill_solid';
    const isOutlineBtn = buttonStyle === 'icon_outline' || buttonStyle === 'pill_outline';
    const isGlassBtn = buttonStyle === 'icon_glass' || buttonStyle === 'pill_glass';
    const btnBg = isOutlineBtn
      ? 'transparent'
      : card.buttonBgColor?.trim()
        ? isGlassBtn
          ? hexToRgba(card.buttonBgColor.trim(), 0.38)
          : card.buttonBgColor.trim()
        : isSolidBtn
          ? '#FFFFFF'
          : 'rgba(255, 255, 255, 0.22)';
    const btnFg = card.buttonTextColor?.trim()
      ? card.buttonTextColor.trim()
      : isSolidBtn
        ? '#111827'
        : '#FFFFFF';

    if (isPillButton) {
      return (
        <span
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold tracking-wide whitespace-nowrap transition-transform duration-300 group-hover:translate-x-0.5 ${
            buttonStyle === 'pill_glass' ? 'backdrop-blur-md' : ''
          }`}
          style={{
            backgroundColor: btnBg,
            color: btnFg,
            border: isOutlineBtn
              ? `1.5px solid ${btnFg}`
              : buttonStyle === 'pill_glass'
                ? `1px solid ${hexToRgba(btnFg, 0.28)}`
                : 'none',
            fontFamily: customSubFontFamily
          }}
        >
          <span>{buttonLabelText}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </span>
      );
    }

    return (
      <span
        className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
          buttonStyle === 'icon_glass' ? 'backdrop-blur-md' : ''
        }`}
        style={{
          backgroundColor: btnBg,
          color: btnFg,
          border: isOutlineBtn
            ? `1.5px solid ${btnFg}`
            : buttonStyle === 'icon_glass'
              ? `1px solid ${hexToRgba(btnFg, 0.24)}`
              : 'none'
        }}
      >
        <ArrowUpRight className="w-4 h-4" />
      </span>
    );
  };

  const getBackdropStyle = (): React.CSSProperties | undefined => {
    if (!hasOverlayText) return undefined;
    if (overlayStyle === 'none' || overlayStyle === 'glass_box' || overlayStyle === 'solid_bar') {
      return undefined;
    }
    if (overlayStyle === 'full_dark') {
      return { backgroundColor: `rgba(0, 0, 0, ${(overlayOpacity * 0.65).toFixed(2)})` };
    }
    // gradient
    const strong = overlayOpacity.toFixed(2);
    const mid = (overlayOpacity * 0.36).toFixed(2);
    if (isMiddlePos) {
      return {
        background: `radial-gradient(circle, rgba(0,0,0,${(overlayOpacity * 0.78).toFixed(2)}) 0%, rgba(0,0,0,${(overlayOpacity * 0.32).toFixed(2)}) 100%)`
      };
    }
    if (isTopPos) {
      return {
        background: `linear-gradient(to bottom, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 48%, transparent 100%)`
      };
    }
    return {
      background: `linear-gradient(to top, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 48%, transparent 100%)`
    };
  };

  const textShadowStyle =
    overlayStyle === 'none'
      ? { textShadow: '0 2px 10px rgba(0,0,0,0.65), 0 1px 2px rgba(0,0,0,0.45)' }
      : undefined;

  const isBoxedOverlay = overlayStyle === 'glass_box' || overlayStyle === 'solid_bar';

  const cardInner = (
    <div
      className={`group relative w-full ${aspectClass} overflow-hidden ${roundedClass} shadow-xs`}
      style={{
        backgroundColor: surfaceColor,
        border: `1px solid ${borderColor}`
      }}
    >
      {card.mediaUrl && !imgError ? (
        <img
          src={card.mediaUrl}
          alt={card.title || 'Imagem'}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover ${imageEffectClass}`}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center"
          style={{ color: mutedColor }}
        >
          <ImageIcon className="w-7 h-7 opacity-50" />
          <span className="text-xs font-medium">Envie uma foto ou informe a URL</span>
        </div>
      )}

      {hasOverlayText && (
        <div
          className={`absolute inset-0 flex flex-col ${containerJustifyClass} ${
            overlayStyle === 'solid_bar' && !isMiddlePos ? 'p-0' : 'p-4'
          }`}
          style={getBackdropStyle()}
        >
          <div
            className={`${
              isCenteredPos
                ? 'flex flex-col items-center text-center gap-2.5'
                : 'flex items-end justify-between gap-3 text-left'
            } ${
              overlayStyle === 'glass_box'
                ? 'rounded-xl px-4 py-3 backdrop-blur-md border'
                : overlayStyle === 'solid_bar'
                  ? isMiddlePos
                    ? 'rounded-xl px-5 py-3.5'
                    : 'w-full px-4 py-3.5'
                  : 'w-full'
            }`}
            style={
              isBoxedOverlay
                ? {
                    backgroundColor:
                      overlayStyle === 'glass_box'
                        ? `rgba(12, 12, 16, ${(overlayOpacity * 0.58).toFixed(2)})`
                        : `rgba(12, 12, 16, ${Math.max(0.76, overlayOpacity).toFixed(2)})`,
                    borderColor:
                      overlayStyle === 'glass_box' ? 'rgba(255, 255, 255, 0.22)' : 'transparent'
                  }
                : undefined
            }
          >
            <div className={`min-w-0 ${isCenteredPos ? 'w-full' : 'flex-1'}`}>
              {card.title?.trim() && (
                <p
                  className={`${titleSizeClass} ${isUppercase ? 'uppercase tracking-[0.14em]' : ''}`}
                  style={{
                    color: overlayTextColor,
                    fontFamily: customFontFamily,
                    ...textShadowStyle
                  }}
                >
                  {card.title}
                </p>
              )}
              {card.subtitle?.trim() && (
                <p
                  className={`${subtitleSizeClass} ${isUppercase ? 'uppercase tracking-[0.1em]' : ''}`}
                  style={{
                    color: overlaySubColor,
                    fontFamily: customSubFontFamily,
                    ...textShadowStyle
                  }}
                >
                  {card.subtitle}
                </p>
              )}
            </div>
            {renderCardButton()}
          </div>
        </div>
      )}

      {!hasOverlayText && showButton && (
        <div
          className={`absolute inset-0 pointer-events-none flex p-3.5 ${
            isMiddlePos
              ? 'items-center justify-center'
              : isTopPos
                ? isCenteredPos
                  ? 'items-start justify-center'
                  : 'items-start justify-end'
                : isCenteredPos
                  ? 'items-end justify-center'
                  : 'items-end justify-end'
          }`}
        >
          {renderCardButton()}
        </div>
      )}
    </div>
  );

  if (linkHref) {
    const isExternal = linkHref.startsWith('http');
    return (
      <a
        href={linkHref}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        onClick={isPreview ? (e) => e.preventDefault() : undefined}
        className="block w-full transition-transform duration-300 hover:-translate-y-0.5"
      >
        {cardInner}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (!isPreview && card.mediaUrl && onOpenImageLightbox) {
          onOpenImageLightbox(card);
        }
      }}
      className="block w-full text-left cursor-pointer"
    >
      {cardInner}
    </button>
  );
}

export function BioPageCanvas({
  data,
  isPreview = false,
  onLinkClick
}: {
  data: BioPageData;
  isPreview?: boolean;
  onLinkClick?: (item: BioLinkItem) => void;
}) {
  const cardFonts = (data.cards || [])
    .map((c) => c.textFont?.trim())
    .filter((f): f is string => Boolean(f));

  useGoogleFontLoader([
    data.titleFont || 'Raleway',
    data.bodyFont || 'Poppins',
    'Cinzel',
    'Roboto',
    ...cardFonts
  ]);

  const [lightboxCard, setLightboxCard] = useState<BioMediaCard | null>(null);
  const clipUid = useId().replace(/:/g, '');
  const curveClipId = `bio-curved-mask-${clipUid}`;
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const coverVideoRef = useRef<HTMLVideoElement | null>(null);

  const wantSound = Boolean(data.bgVideoSoundEnabled);
  const [isBgMuted, setIsBgMuted] = useState<boolean>(!wantSound);

  useEffect(() => {
    setIsBgMuted(!wantSound);
  }, [wantSound]);

  const bgColor = data.bgColor || '#FFFFFF';
  const surfaceColor = data.surfaceColor || '#F9FAFB';
  const textColor = data.textColor || '#101828';
  const mutedColor = data.mutedColor || '#667085';
  const accentColor = data.accentColor || '#475467';
  const buttonTextColor = data.buttonTextColor || textColor;
  const titleFont = data.titleFont || 'Raleway';
  const bodyFont = data.bodyFont || 'Poppins';
  const headerLayout: BioHeaderLayout = data.headerLayout || 'classic';
  const isCurvedCover = headerLayout === 'curved-cover';
  const socialsPosition: 'top' | 'bottom' =
    data.socialsPosition || (isCurvedCover ? 'top' : 'bottom');
  const isCentered = isCurvedCover ? true : data.alignment === 'center';

  const coverPosX = typeof data.coverPositionX === 'number' ? data.coverPositionX : 50;
  const coverPosY = typeof data.coverPositionY === 'number' ? data.coverPositionY : 50;
  const bgPosX = typeof data.bgPositionX === 'number' ? data.bgPositionX : 50;
  const bgPosY = typeof data.bgPositionY === 'number' ? data.bgPositionY : 50;
  const bgAutoplay = data.bgVideoAutoplay !== false;
  const resolvedBgVideoUrl =
    data.bgVideoUrl?.trim() ||
    (isVideoUrl(data.bgImageUrl) ? data.bgImageUrl!.trim() : '');
  const resolvedBgImageUrl =
    data.bgImageUrl && !isVideoUrl(data.bgImageUrl) ? data.bgImageUrl.trim() : '';
  const coverIsVideo = isVideoUrl(data.coverBannerUrl);
  const hasAnyBgVideo = Boolean(resolvedBgVideoUrl || coverIsVideo);

  useEffect(() => {
    if (!hasAnyBgVideo) return;
    const syncVideoPlayback = (videoEl: HTMLVideoElement | null) => {
      if (!videoEl) return;
      videoEl.muted = isBgMuted;
      if (bgAutoplay) {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Browser blocked unmuted autoplay before interaction: fallback silently to muted
            if (!videoEl.muted) {
              videoEl.muted = true;
              setIsBgMuted(true);
              videoEl.play().catch(() => {});
            }
          });
        }
      } else {
        videoEl.pause();
      }
    };
    syncVideoPlayback(bgVideoRef.current);
    syncVideoPlayback(coverVideoRef.current);
  }, [hasAnyBgVideo, isBgMuted, bgAutoplay, resolvedBgVideoUrl, data.coverBannerUrl]);

  const handleToggleBgAudio = () => {
    const nextMuted = !isBgMuted;
    setIsBgMuted(nextMuted);
    [bgVideoRef.current, coverVideoRef.current].forEach((el) => {
      if (!el) return;
      el.muted = nextMuted;
      if (!nextMuted && el.paused) {
        el.play().catch(() => {});
      }
    });
  };

  const activeLinks = (data.links || []).filter((l) => l.active);
  const activeSocials = (data.socials || []).filter((s) => s.active && s.url?.trim());
  const activeCards = (data.cards || []).filter((c) => c.active && c.mediaUrl?.trim());

  const avatarDimension =
    data.avatarSize === 'sm'
      ? 'w-20 h-20'
      : data.avatarSize === 'md'
        ? 'w-24 h-24 sm:w-28 sm:h-28'
        : isCurvedCover
          ? 'w-24 h-24 sm:w-[106px] sm:h-[106px]'
          : 'w-28 h-28 sm:w-[132px] sm:h-[132px]';

  const avatarEffectClass =
    data.imageEffect === 'soft_zoom'
      ? 'transition-transform duration-700 ease-out group-hover:scale-105'
      : data.imageEffect === 'bw_to_color'
        ? 'grayscale transition-all duration-700 ease-out group-hover:grayscale-0 group-hover:scale-105'
        : data.imageEffect === 'elevate'
          ? 'transition-transform duration-500 ease-out group-hover:scale-[1.03]'
          : '';

  const hairlineBorder = hexToRgba(textColor, 0.14);
  const softBorder = hexToRgba(textColor, 0.12);
  const monogram = (data.displayName || 'F').trim().charAt(0).toUpperCase();
  const cardRoundedClass = data.buttonStyle === 'cinema_soft' ? 'rounded-[4px]' : 'rounded-xl';

  const renderSocialRow = (extraClass = '') => {
    if (activeSocials.length === 0) return null;
    return (
      <div
        className={`flex flex-wrap items-center gap-4 sm:gap-5 ${
          isCentered ? 'justify-center' : 'justify-start'
        } ${extraClass}`}
      >
        {activeSocials.map((social) => {
          const href = resolveSocialHref(social);
          const isExternal = href.startsWith('http');
          return (
            <a
              key={social.id}
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              aria-label={social.platform}
              title={social.platform.charAt(0).toUpperCase() + social.platform.slice(1)}
              className="p-1.5 -m-1.5 rounded-lg transition-all duration-300 hover:-translate-y-0.5 hover:opacity-100 opacity-90"
              style={{ color: isCurvedCover ? textColor : accentColor }}
            >
              {renderBioSocialIcon(social.platform, 'w-[20px] h-[20px]')}
            </a>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="relative w-full min-h-full flex flex-col justify-between overflow-x-hidden transition-colors duration-300"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        fontFamily: `"${bodyFont}", system-ui, -apple-system, sans-serif`
      }}
    >
      {/* Full-bleed background image or video (fills full viewport on desktop) */}
      {(resolvedBgVideoUrl || resolvedBgImageUrl) && (
        <div
          className={`pointer-events-none ${
            isPreview ? 'absolute inset-0' : 'fixed inset-0'
          } z-0 overflow-hidden`}
        >
          {resolvedBgVideoUrl ? (
            <video
              ref={bgVideoRef}
              key={resolvedBgVideoUrl}
              src={resolvedBgVideoUrl}
              poster={resolvedBgImageUrl || undefined}
              autoPlay={bgAutoplay}
              loop
              muted={isBgMuted}
              playsInline
              className="w-full h-full object-cover"
              style={{ objectPosition: `${bgPosX}% ${bgPosY}%` }}
            />
          ) : (
            <img
              src={resolvedBgImageUrl}
              alt=""
              className="w-full h-full object-cover"
              style={{ objectPosition: `${bgPosX}% ${bgPosY}%` }}
              referrerPolicy="no-referrer"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: bgColor,
              opacity:
                typeof data.bgImageOverlayOpacity === 'number'
                  ? data.bgImageOverlayOpacity
                  : 0.72
            }}
          />
        </div>
      )}

      {/* Optional visitor audio control whenever a background or cover video is active */}
      {hasAnyBgVideo && (
        <button
          type="button"
          onClick={handleToggleBgAudio}
          className={`${
            isPreview ? 'absolute' : 'fixed'
          } top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium backdrop-blur-md transition-all cursor-pointer shadow-sm`}
          style={{
            backgroundColor: hexToRgba(bgColor, 0.72),
            color: textColor,
            border: `1px solid ${hexToRgba(textColor, 0.16)}`
          }}
          title={isBgMuted ? 'Ligar som do vídeo' : 'Desligar som do vídeo'}
        >
          {isBgMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5" />
              <span>Som</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5" />
              <span>Som ligado</span>
            </>
          )}
        </button>
      )}

      {/* HEADER COVER: Full-bleed across entire desktop & mobile width */}
      {isCurvedCover ? (
        <div className="relative z-10 w-full">
          {/* SVG cubic-bezier arch clipPath */}
          <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
            <defs>
              <clipPath id={curveClipId} clipPathUnits="objectBoundingBox">
                <path d="M 0,1 L 0,0 L 1,0 L 1,1 C .65 .8, .35 .8, 0 1 Z" />
              </clipPath>
            </defs>
          </svg>

          <div
            className={`relative w-full ${
              isPreview ? 'h-44 sm:h-52' : 'h-44 sm:h-56 md:h-72 lg:h-80'
            } overflow-hidden`}
          >
            <div
              className="w-full h-full overflow-hidden"
              style={{
                clipPath: `url(#${curveClipId})`,
                WebkitClipPath: `url(#${curveClipId})`
              }}
            >
              {data.coverBannerUrl ? (
                coverIsVideo ? (
                  <video
                    ref={coverVideoRef}
                    key={data.coverBannerUrl}
                    src={data.coverBannerUrl}
                    autoPlay={bgAutoplay}
                    loop
                    muted={isBgMuted}
                    playsInline
                    className="w-full h-full object-cover"
                    style={{ objectPosition: `${coverPosX}% ${coverPosY}%` }}
                  />
                ) : (
                  <img
                    src={data.coverBannerUrl}
                    alt="Capa"
                    className="w-full h-full object-cover"
                    style={{ objectPosition: `${coverPosX}% ${coverPosY}%` }}
                    referrerPolicy="no-referrer"
                  />
                )
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(160deg, ${hexToRgba(
                      accentColor,
                      0.26
                    )} 0%, ${surfaceColor} 100%)`
                  }}
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        data.coverBannerUrl && (
          <div
            className={`relative z-10 w-full ${
              isPreview ? 'h-40 sm:h-48' : 'h-44 sm:h-56 md:h-72 lg:h-80'
            } overflow-hidden`}
          >
            {coverIsVideo ? (
              <video
                ref={coverVideoRef}
                key={data.coverBannerUrl}
                src={data.coverBannerUrl}
                autoPlay={bgAutoplay}
                loop
                muted={isBgMuted}
                playsInline
                className="w-full h-full object-cover"
                style={{ objectPosition: `${coverPosX}% ${coverPosY}%` }}
              />
            ) : (
              <img
                src={data.coverBannerUrl}
                alt="Capa"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                style={{ objectPosition: `${coverPosX}% ${coverPosY}%` }}
                referrerPolicy="no-referrer"
              />
            )}
            <div
              className="absolute inset-x-0 bottom-0 h-20"
              style={{
                background: `linear-gradient(to top, ${bgColor}, transparent)`
              }}
            />
          </div>
        )
      )}

      <div
        className={`relative z-10 w-full max-w-[460px] mx-auto px-5 sm:px-6 ${
          isCurvedCover
            ? '-mt-16 sm:-mt-[74px] pt-0 pb-12'
            : data.coverBannerUrl
              ? '-mt-14 pt-0 pb-12'
              : 'pt-12 sm:pt-16 pb-12'
        } flex-1 flex flex-col`}
      >
        {/* Profile Header */}
        <header
          className={`flex flex-col ${
            isCentered ? 'items-center text-center' : 'items-start text-left'
          } ${isCurvedCover ? 'mb-6' : 'mb-9 sm:mb-10'}`}
        >
          <div
            className={`group relative ${avatarDimension} rounded-full overflow-hidden ${
              isCurvedCover ? 'mb-4 shadow-md' : 'mb-6 shadow-xs'
            } shrink-0 transition-shadow duration-500 ${
              data.imageEffect === 'elevate' ? 'hover:-translate-y-1 shadow-lg' : ''
            }`}
            style={{
              border: isCurvedCover
                ? `4px solid ${bgColor}`
                : `1.5px solid ${hexToRgba(textColor, 0.14)}`,
              backgroundColor: surfaceColor
            }}
          >
            {data.avatarUrl ? (
              <img
                src={data.avatarUrl}
                alt={data.displayName || 'Foto de perfil'}
                className={`w-full h-full object-cover ${avatarEffectClass}`}
                style={{ objectPosition: data.avatarPosition || '50% 15%' }}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-bold text-3xl select-none"
                style={{
                  color: accentColor,
                  fontFamily: `"${titleFont}", sans-serif`
                }}
              >
                {monogram}
              </div>
            )}
          </div>

          {data.eyebrow?.trim() && (
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-2"
              style={{ color: accentColor }}
            >
              {data.eyebrow}
            </p>
          )}

          <h1
            className={`${
              isCurvedCover
                ? 'text-[23px] sm:text-[26px] font-normal tracking-[0.04em] leading-[1.2] mb-1.5'
                : 'text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.12] mb-3.5'
            }`}
            style={{
              color: textColor,
              fontFamily: `"${titleFont}", sans-serif`
            }}
          >
            {data.displayName || 'Seu Estúdio'}
          </h1>

          {data.bioText?.trim() && (
            <p
              className={`${
                isCurvedCover
                  ? 'text-[11px] sm:text-[11.5px] uppercase tracking-[0.07em] leading-[1.6] font-normal max-w-[400px]'
                  : `text-[14.5px] sm:text-[15px] leading-[1.65] font-normal ${
                      isCentered ? 'max-w-[420px]' : 'max-w-[460px]'
                    }`
              }`}
              style={{ color: isCurvedCover ? textColor : mutedColor }}
            >
              {data.bioText}
            </p>
          )}

          {socialsPosition === 'top' && renderSocialRow('mt-5')}
        </header>

        {/* Action Links List */}
        {activeLinks.length === 0 ? (
          (activeCards.length > 0 || Boolean(data.tagline?.trim())) && (
            <div
              className="w-full border-t"
              style={{ borderColor: hairlineBorder }}
              aria-hidden="true"
            />
          )
        ) : (
        <nav aria-label="Links principais" className="w-full">
            <div className={data.buttonStyle === 'line' ? 'flex flex-col' : 'flex flex-col gap-3'}>
              {activeLinks.map((item, idx) => {
                const indexLabel = String(idx + 1).padStart(2, '0');
                const href = resolveBioLinkHref(item);
                const isExternal = href.startsWith('http');

                const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
                  if (isPreview) {
                    e.preventDefault();
                    return;
                  }
                  if (onLinkClick) {
                    onLinkClick(item);
                  }
                };

                if (data.buttonStyle === 'line') {
                  return (
                    <a
                      key={item.id}
                      href={href}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={handleClick}
                      className="group flex items-center justify-between gap-4 py-4 sm:py-[18px] transition-all duration-300"
                      style={{
                        borderBottom: `1px solid ${hairlineBorder}`
                      }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className="shrink-0 transition-transform duration-300 group-hover:scale-110"
                          style={{ color: accentColor }}
                        >
                          {renderBioLinkIcon(item.icon, 'w-[18px] h-[18px]')}
                        </span>
                        <div className="min-w-0 text-left">
                          <span
                            className="block text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.14em] truncate transition-transform duration-300 group-hover:translate-x-1"
                            style={{ color: textColor }}
                          >
                            {item.label}
                          </span>
                          {item.subtitle?.trim() && (
                            <span
                              className="block text-[11.5px] truncate mt-0.5 transition-transform duration-300 group-hover:translate-x-1"
                              style={{ color: mutedColor }}
                            >
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className="shrink-0 text-[12px] font-medium tabular-nums transition-all duration-300 group-hover:translate-x-0.5"
                        style={{ color: mutedColor }}
                      >
                        {data.showNumbers ? (
                          indexLabel
                        ) : (
                          <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                        )}
                      </span>
                    </a>
                  );
                }

                if (data.buttonStyle === 'cinema_soft') {
                  return (
                    <a
                      key={item.id}
                      href={href}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={handleClick}
                      className="group relative flex flex-col items-center justify-center text-center px-6 py-[18px] rounded-[4px] transition-all duration-200 hover:brightness-95 active:scale-[0.99]"
                      style={{
                        backgroundColor: surfaceColor,
                        color: buttonTextColor
                      }}
                    >
                      <span className="text-[13px] font-normal tracking-[0.01em] truncate max-w-full">
                        {item.label}
                      </span>
                      {item.subtitle?.trim() && (
                        <span
                          className="block text-[11px] truncate mt-0.5 max-w-full opacity-75"
                          style={{ color: buttonTextColor }}
                        >
                          {item.subtitle}
                        </span>
                      )}
                    </a>
                  );
                }

                const isSolid = data.buttonStyle === 'solid';
                const isSoft = data.buttonStyle === 'soft_surface';

                return (
                  <a
                    key={item.id}
                    href={href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    onClick={handleClick}
                    className="group flex items-center justify-between gap-4 px-5 py-4 rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                    style={{
                      backgroundColor: isSolid
                        ? textColor
                        : isSoft
                          ? surfaceColor
                          : 'transparent',
                      border: `1px solid ${isSolid ? textColor : softBorder}`,
                      color: isSolid ? bgColor : buttonTextColor
                    }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="shrink-0 transition-transform duration-300 group-hover:scale-110"
                        style={{ color: isSolid ? bgColor : accentColor }}
                      >
                        {renderBioLinkIcon(item.icon, 'w-[18px] h-[18px]')}
                      </span>
                      <div className="min-w-0 text-left">
                        <span className="block text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.13em] truncate">
                          {item.label}
                        </span>
                        {item.subtitle?.trim() && (
                          <span
                            className="block text-[11.5px] truncate mt-0.5"
                            style={{
                              color: isSolid ? hexToRgba(bgColor, 0.72) : mutedColor
                            }}
                          >
                            {item.subtitle}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className="shrink-0 text-[12px] font-medium tabular-nums"
                      style={{
                        color: isSolid ? hexToRgba(bgColor, 0.75) : mutedColor
                      }}
                    >
                      {data.showNumbers ? (
                        indexLabel
                      ) : (
                        <ArrowUpRight className="w-4 h-4 opacity-75 group-hover:opacity-100" />
                      )}
                    </span>
                  </a>
                );
              })}
            </div>
        </nav>
        )}

        {/* Optional Editorial Statement / Tagline (e.g. "Mais do que assistir. Sentir novamente.") */}
        {data.tagline?.trim() && (
          <p
            className={`text-[13px] sm:text-[13.5px] leading-relaxed mt-7 mb-1 ${
              isCentered ? 'text-center' : 'text-left'
            }`}
            style={{ color: textColor }}
          >
            {data.tagline}
          </p>
        )}

        {/* Video & Image Media Cards */}
        {activeCards.length > 0 && (
          <section aria-label="Vídeos e destaques" className="w-full flex flex-col gap-5 mt-6">
            {activeCards.map((card) => (
              <BioMediaCardItem
                key={card.id}
                card={card}
                roundedClass={cardRoundedClass}
                surfaceColor={surfaceColor}
                borderColor={softBorder}
                textColor={textColor}
                mutedColor={mutedColor}
                titleFont={titleFont}
                bodyFont={bodyFont}
                imageEffectClass={avatarEffectClass}
                isPreview={isPreview}
                onOpenImageLightbox={setLightboxCard}
              />
            ))}
          </section>
        )}

        {/* Bottom Monochrome Social Icons */}
        {socialsPosition === 'bottom' && renderSocialRow('mt-8 pt-1')}
      </div>

      {/* Subtle Footer Credit */}
      {data.showFooterCredit && (
        <footer className="relative z-10 w-full max-w-[460px] mx-auto px-5 sm:px-6 pb-8 pt-2">
          <div className={`flex ${isCentered ? 'justify-center' : 'justify-start'}`}>
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm"
              style={{
                backgroundColor: surfaceColor,
                border: `1px solid ${softBorder}`,
                color: mutedColor
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span>{data.footerCreditText?.trim() || 'Criado com Frame+'}</span>
            </div>
          </div>
        </footer>
      )}

      {/* Fullscreen Image Card Lightbox */}
      {lightboxCard && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxCard(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxCard(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fechar imagem"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxCard.mediaUrl}
              alt={lightboxCard.title || 'Imagem'}
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
              referrerPolicy="no-referrer"
            />
            {lightboxCard.showTextOverlay !== false &&
              (lightboxCard.title?.trim() || lightboxCard.subtitle?.trim()) && (
                <div className="text-center text-white max-w-xl">
                  {lightboxCard.title?.trim() && (
                    <p
                      className="text-base font-semibold"
                      style={{
                        fontFamily: lightboxCard.textFont?.trim()
                          ? `"${lightboxCard.textFont.trim()}", sans-serif`
                          : undefined
                      }}
                    >
                      {lightboxCard.title}
                    </p>
                  )}
                  {lightboxCard.subtitle?.trim() && (
                    <p className="text-xs text-white/75 mt-1">{lightboxCard.subtitle}</p>
                  )}
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PublicBioView({ bioSlug }: { bioSlug: string }) {
  const [bio, setBio] = useState<BioPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(`/api/bios/lookup?slug=${encodeURIComponent(bioSlug)}`);
        if (!res.ok) {
          if (active) setNotFound(true);
          return;
        }
        const data = await res.json();
        if (active) {
          if (data && data.published !== false) {
            setBio(data);
            document.title = `${data.displayName || 'Link na Bio'} • Link na Bio`;
          } else {
            setNotFound(true);
          }
        }
      } catch (err) {
        console.error('Error loading public bio:', err);
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [bioSlug]);

  const handleTrackClick = (item: BioLinkItem) => {
    if (!bio?.id) return;
    try {
      fetch(`/api/bios/${encodeURIComponent(bio.id)}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId: item.id }),
        keepalive: true
      }).catch(() => {});
    } catch {}
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 text-gray-500">
        <Loader2 className="w-7 h-7 animate-spin text-[#D05634]" />
        <span className="text-xs font-medium tracking-wider uppercase text-gray-400">
          Carregando Link na Bio...
        </span>
      </div>
    );
  }

  if (notFound || !bio) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center mb-5">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Link na Bio não encontrado</h1>
        <p className="text-sm text-gray-500 max-w-sm mb-6">
          O endereço <span className="font-mono text-gray-700">/bio/{bioSlug}</span> não existe ou ainda não foi publicado.
        </p>
        <a
          href="/?app=1"
          className="px-5 py-2.5 rounded-xl bg-[#D05634] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#b84a2b] transition-colors"
        >
          Ir para o Frame+
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex">
      <BioPageCanvas data={bio} onLinkClick={handleTrackClick} />
    </div>
  );
}
