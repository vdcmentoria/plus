import React, { useEffect, useMemo, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { VaultSafeThumb } from '../SecurePhotoProtection';
import { getPhotobookDisplayCandidates } from './photobookCanvasRenderer';

interface PhotobookThumbProps {
  src: string;
  collection?: any;
  preferredWidth?: number;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  onNaturalSize?: (w: number, h: number) => void;
}

/**
 * Resilient image element for Photobook Studio dock thumbnails, spread slots,
 * and preview cards. Handles media-vault blobs and automatically cycles through
 * Drive/CDN/proxy fallback URLs on load errors so images never render broken.
 */
export const PhotobookThumb: React.FC<PhotobookThumbProps> = ({
  src,
  collection,
  preferredWidth = 1600,
  alt = '',
  className = 'w-full h-full object-cover',
  style,
  draggable = false,
  onNaturalSize,
}) => {
  const isVault = typeof src === 'string' && src.startsWith('/api/media-vault/');
  const candidates = useMemo(
    () => (isVault ? [src] : getPhotobookDisplayCandidates(src, collection, preferredWidth)),
    [isVault, src, collection, preferredWidth]
  );

  const [attemptIdx, setAttemptIdx] = useState(0);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    setAttemptIdx(0);
    setExhausted(false);
  }, [src, preferredWidth, collection?.id]);

  if (!src) {
    return <div className="w-full h-full bg-neutral-800/40" />;
  }

  if (isVault) {
    return (
      <VaultSafeThumb
        url={src}
        alt={alt}
        className={className}
        style={style}
        collection={collection}
        isPurchased
        onNaturalSize={onNaturalSize}
      />
    );
  }

  if (exhausted || !candidates[attemptIdx]) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-neutral-800/80 text-neutral-500"
        title="Não foi possível carregar a miniatura"
      >
        <ImageOff className="w-4 h-4 opacity-60" />
      </div>
    );
  }

  const currentUrl = candidates[attemptIdx];
  const isSameOrigin = currentUrl.startsWith('/');

  return (
    <img
      src={currentUrl}
      alt={alt}
      className={className}
      style={style}
      draggable={draggable}
      decoding="async"
      referrerPolicy={isSameOrigin ? 'same-origin' : 'no-referrer'}
      onLoad={(e) => {
        const w = e.currentTarget.naturalWidth;
        const h = e.currentTarget.naturalHeight;
        if (w > 0 && h > 0) onNaturalSize?.(w, h);
      }}
      onError={() => {
        if (attemptIdx + 1 < candidates.length) {
          setAttemptIdx((prev) => prev + 1);
        } else {
          setExhausted(true);
        }
      }}
    />
  );
};
