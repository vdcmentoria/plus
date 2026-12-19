import React from 'react';
import { Layers } from 'lucide-react';
import {
  COVER_BOTTOM_FADE_OPTIONS,
  CoverBottomFadeMode,
  DEFAULT_COVER_BOTTOM_FADE_CUSTOM_COLOR,
  DEFAULT_COVER_BOTTOM_FADE_HEIGHT,
  buildCoverBottomFadeGradient,
  resolveCoverBottomFadeColor,
} from '../lib/coverFade';

export interface CoverBottomFadeControlsProps {
  mode?: CoverBottomFadeMode;
  customColor?: string;
  heightPct?: number;
  pageBgColor?: string;
  heroTextColor?: string;
  showHeroTextColorPicker?: boolean;
  onChangeMode: (mode: CoverBottomFadeMode) => void;
  onChangeCustomColor: (hex: string) => void;
  onChangeHeightPct: (heightPct: number) => void;
  onChangeHeroTextColor?: (hex: string) => void;
  title?: string;
  subtitle?: string;
}

const CUSTOM_FADE_SWATCHES = [
  '#FFFFFF',
  '#FAF7F2',
  '#F3EFE6',
  '#EAE6DF',
  '#18181B',
  '#000000',
];

export function CoverBottomFadeControls({
  mode = 'none',
  customColor = DEFAULT_COVER_BOTTOM_FADE_CUSTOM_COLOR,
  heightPct = DEFAULT_COVER_BOTTOM_FADE_HEIGHT,
  pageBgColor = '#FFFFFF',
  heroTextColor = '',
  showHeroTextColorPicker = false,
  onChangeMode,
  onChangeCustomColor,
  onChangeHeightPct,
  onChangeHeroTextColor,
  title = 'Degradê Inferior (Transição)',
  subtitle = 'Dissolve a base da capa suavemente até a galeria.',
}: CoverBottomFadeControlsProps) {
  const activeMode: CoverBottomFadeMode = mode || 'none';
  const clampedHeight = Math.min(85, Math.max(15, Number(heightPct || DEFAULT_COVER_BOTTOM_FADE_HEIGHT)));

  return (
    <div className="space-y-3">
      <div>
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          <Layers className="w-3.5 h-3.5 text-[#D05634]" />
          <span>{title}</span>
        </span>
        <span className="block text-[10px] text-gray-400 dark:text-zinc-500 mt-0.5">
          {subtitle}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {COVER_BOTTOM_FADE_OPTIONS.map((opt) => {
          const isSelected = activeMode === opt.id;
          const swatchColor =
            opt.id === 'bg'
              ? pageBgColor || '#FFFFFF'
              : opt.id === 'white'
              ? '#FFFFFF'
              : opt.id === 'black'
              ? '#09090B'
              : opt.id === 'custom'
              ? customColor || '#FFFFFF'
              : null;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeMode(opt.id)}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                isSelected
                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] dark:text-[#FF9E80] shadow-xs'
                  : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
              }`}
            >
              {/* Visual Mini Fade Thumbnail */}
              <div className="w-full h-6 rounded-md overflow-hidden relative bg-gradient-to-br from-slate-500 via-zinc-500 to-stone-700 border border-black/10">
                {swatchColor && (
                  <div
                    className="absolute inset-x-0 bottom-0 h-[72%]"
                    style={{ background: buildCoverBottomFadeGradient(swatchColor) }}
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight truncate">{opt.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {activeMode === 'custom' && (
        <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200/80 dark:border-zinc-700/70 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-gray-700 dark:text-zinc-300">
              Cor personalizada
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="text-[10px] font-mono uppercase text-gray-500">
                {customColor}
              </span>
              <input
                type="color"
                value={customColor}
                onChange={(e) => onChangeCustomColor(e.target.value)}
                className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {CUSTOM_FADE_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChangeCustomColor(hex)}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  customColor.toLowerCase() === hex.toLowerCase()
                    ? 'ring-2 ring-[#D05634] ring-offset-1 border-gray-400'
                    : 'border-gray-300'
                }`}
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>
      )}

      {activeMode !== 'none' && (
        <div className="space-y-2 pt-1">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-gray-600 dark:text-zinc-400 font-medium">
                Altura da transição
              </span>
              <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">
                {clampedHeight}%
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={85}
              step={5}
              value={clampedHeight}
              onChange={(e) => onChangeHeightPct(Number(e.target.value))}
              className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {showHeroTextColorPicker && onChangeHeroTextColor && (
            <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-gray-600 dark:text-zinc-300">
                Cor do texto na capa
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeHeroTextColor('')}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                    !heroTextColor || heroTextColor.toLowerCase() === '#ffffff'
                      ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                      : 'border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 bg-white dark:bg-zinc-900'
                  }`}
                >
                  Branco
                </button>
                <button
                  type="button"
                  onClick={() => onChangeHeroTextColor('#27272A')}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                    heroTextColor && heroTextColor.toLowerCase() === '#27272a'
                      ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                      : 'border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 bg-white dark:bg-zinc-900'
                  }`}
                >
                  Escuro
                </button>
                <input
                  type="color"
                  value={heroTextColor || '#FFFFFF'}
                  onChange={(e) => onChangeHeroTextColor(e.target.value)}
                  title="Cor personalizada do texto sobre a capa"
                  className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
