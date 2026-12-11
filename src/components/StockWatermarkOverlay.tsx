import React, { useId } from 'react';

export type WatermarkPatternMode = 'diagonal_stock' | 'cross_mosaic' | 'single';

export function isWatermarkEnabledForCollection(collection: any): boolean {
  if (!collection || !collection.storeEnabled) return false;
  if (collection.watermarkEnabled === false) return false;
  if (collection.watermarkEnabled === true) return true;
  // Backwards compatibility for galleries configured before explicit toggle
  return Boolean(collection.watermarkType);
}

export function getEffectiveWatermarkPattern(collection: any): WatermarkPatternMode {
  const raw = collection?.watermarkPattern;
  if (raw === 'single' || raw === 'cross_mosaic' || raw === 'diagonal_stock') {
    return raw;
  }
  // Default to full-coverage stock diagonal pattern for strong screenshot protection
  return 'diagonal_stock';
}

interface StockWatermarkOverlayProps {
  collection: any;
  isPurchased?: boolean;
  variant?: 'grid' | 'lightbox';
}

export function StockWatermarkOverlay({
  collection,
  isPurchased = false,
  variant = 'grid',
}: StockWatermarkOverlayProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (isPurchased || !isWatermarkEnabledForCollection(collection)) {
    return null;
  }

  const patternMode = getEffectiveWatermarkPattern(collection);
  const rawOpacity = typeof collection?.watermarkOpacity === 'number' ? collection.watermarkOpacity : 50;
  const opacity = Math.max(0.05, Math.min(1, rawOpacity / 100));
  const wmType = collection?.watermarkType === 'image' && collection?.watermarkImage ? 'image' : 'text';
  const wmText = String(collection?.watermarkText || 'CÓPIA NÃO AUTORIZADA').trim() || 'CÓPIA NÃO AUTORIZADA';
  const wmColor = String(collection?.watermarkColor || '#FFFFFF');

  // Single-stamp fallback mode (3x3 position grid)
  if (patternMode === 'single') {
    const pos = collection?.watermarkPosition || 'center';
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none flex z-[5]"
        style={{
          opacity,
          alignItems: pos.includes('center') ? 'center' : pos.includes('bottom') ? 'flex-end' : 'flex-start',
          justifyContent: pos.includes('center') ? 'center' : pos.includes('right') ? 'flex-end' : 'flex-start',
          padding: '6%',
          WebkitUserSelect: 'none',
          userSelect: 'none',
        }}
      >
        {wmType === 'image' ? (
          <img
            src={collection.watermarkImage}
            alt=""
            draggable={false}
            className="max-w-[50%] max-h-[50%] object-contain drop-shadow-md"
          />
        ) : (
          <div
            className={`font-black text-center uppercase tracking-wider leading-tight ${
              variant === 'lightbox' ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-3xl'
            }`}
            style={{
              color: wmColor,
              textShadow: '0 2px 6px rgba(0,0,0,0.65), 0 0 2px rgba(0,0,0,0.8)',
            }}
          >
            {wmText}
          </div>
        )}
      </div>
    );
  }

  // Image / Logo tiled in dense diagonal matrix + fine stock security mesh
  if (wmType === 'image') {
    const isDense = patternMode === 'cross_mosaic';
    const tileCount = variant === 'lightbox' ? (isDense ? 20 : 16) : isDense ? 16 : 12;
    const gridCols = variant === 'lightbox' ? 4 : isDense ? 4 : 3;

    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[5]"
        style={{ opacity, WebkitUserSelect: 'none', userSelect: 'none' }}
      >
        {/* Underlying diagonal security mesh makes AI/Photoshop inpainting difficult */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id={`mesh-${rawId}`}
              width={isDense ? 90 : 120}
              height={isDense ? 90 : 120}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-32)"
            >
              <line x1="0" y1="0" x2="120" y2="0" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
              <line x1="0" y1="1" x2="120" y2="1" stroke="rgba(0,0,0,0.22)" strokeWidth="0.8" />
              {isDense && (
                <>
                  <line x1="0" y1="0" x2="0" y2="120" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
                  <circle cx="45" cy="45" r="14" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                </>
              )}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#mesh-${rawId})`} />
        </svg>

        <div
          className="absolute -inset-[35%] grid items-center justify-items-center"
          style={{
            gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
            gap: isDense ? '14px' : '22px',
            transform: 'rotate(-28deg)',
          }}
        >
          {Array.from({ length: tileCount }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-center p-2"
              style={{
                transform: idx % 2 === 1 ? 'translateX(18%)' : undefined,
              }}
            >
              <img
                src={collection.watermarkImage}
                alt=""
                draggable={false}
                className={variant === 'lightbox' ? 'max-w-[140px] max-h-[85px] object-contain drop-shadow' : 'max-w-[85px] max-h-[55px] object-contain drop-shadow'}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Stock-agency dense diagonal repeating text SVG pattern (Shutterstock / Getty style)
  const isCrossMosaic = patternMode === 'cross_mosaic';
  const displayLabel = wmText.toUpperCase().slice(0, 34);
  const subLabel = 'AMOSTRA PROTEGIDA • PROIBIDO PRINT';
  const charCount = Math.max(displayLabel.length, 10);

  // Adaptive tile dimensions so longer phrases never clip inside the SVG brick tile
  const baseFontSize = variant === 'lightbox' ? (isCrossMosaic ? 20 : 23) : isCrossMosaic ? 14 : 16;
  const subFontSize = variant === 'lightbox' ? 9 : 7.5;
  const tileW = Math.max(variant === 'lightbox' ? 320 : 230, Math.round(charCount * baseFontSize * 0.82) + 64);
  const tileH = isCrossMosaic ? (variant === 'lightbox' ? 145 : 110) : variant === 'lightbox' ? 175 : 132;
  const patternId = `wm-stock-${rawId}`;
  const crossPatternId = `wm-cross-${rawId}`;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[5]"
      style={{
        opacity,
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
    >
      <svg className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={patternId}
            width={tileW}
            height={tileH}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-32)"
          >
            {/* Fine intersecting stock security lines + corner reticles */}
            <line
              x1="0"
              y1={tileH * 0.5}
              x2={tileW}
              y2={tileH * 0.5}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            <line
              x1="0"
              y1={tileH * 0.5 + 1}
              x2={tileW}
              y2={tileH * 0.5 + 1}
              stroke="rgba(0,0,0,0.18)"
              strokeWidth="0.8"
              strokeDasharray="6 6"
            />
            <line x1={tileW * 0.5 - 7} y1={tileH * 0.5} x2={tileW * 0.5 + 7} y2={tileH * 0.5} stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
            <line x1={tileW * 0.5} y1={tileH * 0.5 - 7} x2={tileW * 0.5} y2={tileH * 0.5 + 7} stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />

            {/* Row 1 (Primary brick) - dark outline + light fill ensures visibility over white & dark zones */}
            <text
              x={tileW * 0.25}
              y={tileH * 0.28}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={wmColor}
              fillOpacity="0.92"
              stroke="rgba(0,0,0,0.68)"
              strokeWidth={variant === 'lightbox' ? '2.4' : '1.9'}
              paintOrder="stroke fill"
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
              fontWeight="900"
              fontSize={baseFontSize}
              letterSpacing="1.6"
            >
              {displayLabel}
            </text>
            <text
              x={tileW * 0.25}
              y={tileH * 0.28 + baseFontSize * 0.92}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={wmColor}
              fillOpacity="0.65"
              stroke="rgba(0,0,0,0.55)"
              strokeWidth="1.2"
              paintOrder="stroke fill"
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
              fontWeight="700"
              fontSize={subFontSize}
              letterSpacing="1.8"
            >
              {subLabel}
            </text>

            {/* Row 2 (Half-brick horizontal offset for full interlocking coverage) */}
            <text
              x={tileW * 0.75}
              y={tileH * 0.78}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={wmColor}
              fillOpacity="0.92"
              stroke="rgba(0,0,0,0.68)"
              strokeWidth={variant === 'lightbox' ? '2.4' : '1.9'}
              paintOrder="stroke fill"
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
              fontWeight="900"
              fontSize={baseFontSize}
              letterSpacing="1.6"
            >
              {displayLabel}
            </text>
            <text
              x={tileW * 0.75}
              y={tileH * 0.78 + baseFontSize * 0.92}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={wmColor}
              fillOpacity="0.65"
              stroke="rgba(0,0,0,0.55)"
              strokeWidth="1.2"
              paintOrder="stroke fill"
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
              fontWeight="700"
              fontSize={subFontSize}
              letterSpacing="1.8"
            >
              {subLabel}
            </text>
          </pattern>

          {isCrossMosaic && (
            <pattern
              id={crossPatternId}
              width={tileW}
              height={tileH}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(28)"
            >
              <line x1="0" y1="0" x2={tileW} y2="0" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
              <line x1="0" y1="1" x2={tileW} y2="1" stroke="rgba(0,0,0,0.18)" strokeWidth="0.8" />
              <text
                x={tileW * 0.5}
                y={tileH * 0.5}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={wmColor}
                fillOpacity="0.48"
                stroke="rgba(0,0,0,0.45)"
                strokeWidth="1.4"
                paintOrder="stroke fill"
                fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
                fontWeight="800"
                fontSize={Math.max(11, Math.round(baseFontSize * 0.78))}
                letterSpacing="2"
              >
                {displayLabel}
              </text>
            </pattern>
          )}
        </defs>

        {isCrossMosaic && <rect width="100%" height="100%" fill={`url(#${crossPatternId})`} />}
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}

/**
 * Draws the repeating stock-bank diagonal watermark directly into canvas pixels
 * when anti-print Canvas mode is active, preventing canvas export extraction.
 */
export function drawStockWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  collection: any
) {
  if (!isWatermarkEnabledForCollection(collection) || width <= 0 || height <= 0) return;

  const patternMode = getEffectiveWatermarkPattern(collection);
  const rawOpacity = typeof collection?.watermarkOpacity === 'number' ? collection.watermarkOpacity : 50;
  const opacity = Math.max(0.05, Math.min(1, rawOpacity / 100));
  const wmText = String(collection?.watermarkText || 'CÓPIA NÃO AUTORIZADA').trim().toUpperCase() || 'CÓPIA NÃO AUTORIZADA';
  const wmColor = String(collection?.watermarkColor || '#FFFFFF');

  ctx.save();
  ctx.globalAlpha = opacity;

  const minDim = Math.min(width, height);
  const fontSize = Math.max(16, Math.round(minDim * (patternMode === 'single' ? 0.06 : 0.036)));
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (patternMode === 'single') {
    const pos = collection?.watermarkPosition || 'center';
    const x = pos.includes('left') ? width * 0.25 : pos.includes('right') ? width * 0.75 : width * 0.5;
    const y = pos.includes('top') ? height * 0.2 : pos.includes('bottom') ? height * 0.8 : height * 0.5;
    ctx.lineWidth = Math.max(2, fontSize * 0.14);
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.fillStyle = wmColor;
    ctx.strokeText(wmText, x, y);
    ctx.fillText(wmText, x, y);
    ctx.restore();
    return;
  }

  const drawRotatedMatrix = (angleDeg: number, rowStepScale: number, alphaMult: number, withGridLines: boolean) => {
    ctx.save();
    ctx.globalAlpha = opacity * alphaMult;
    ctx.translate(width / 2, height / 2);
    ctx.rotate((angleDeg * Math.PI) / 180);

    const diag = Math.hypot(width, height) * 1.3;
    const textWidth = ctx.measureText(wmText).width;
    const stepX = Math.max(fontSize * 10, textWidth + fontSize * 3);
    const stepY = Math.round(fontSize * rowStepScale);

    ctx.lineWidth = Math.max(1.8, fontSize * 0.14);
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.fillStyle = wmColor;

    let rowIdx = 0;
    for (let y = -diag / 2; y <= diag / 2; y += stepY) {
      if (withGridLines) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.24)';
        ctx.lineWidth = 1;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(-diag / 2, y + stepY * 0.5);
        ctx.lineTo(diag / 2, y + stepY * 0.5);
        ctx.stroke();
        ctx.restore();
      }
      const rowOffset = rowIdx % 2 === 1 ? stepX * 0.5 : 0;
      for (let x = -diag / 2 - stepX; x <= diag / 2 + stepX; x += stepX) {
        const px = x + rowOffset;
        ctx.strokeText(wmText, px, y);
        ctx.fillText(wmText, px, y);
      }
      rowIdx++;
    }
    ctx.restore();
  };

  if (patternMode === 'cross_mosaic') {
    drawRotatedMatrix(28, 3.8, 0.45, false);
    drawRotatedMatrix(-32, 3.4, 0.95, true);
  } else {
    drawRotatedMatrix(-32, 4.2, 0.95, true);
  }

  ctx.restore();
}
