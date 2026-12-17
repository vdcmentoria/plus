import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  SlidersHorizontal,
  Tag,
  Trash2,
  X
} from 'lucide-react';
import { normalizePhotoKey } from '../lib/faceRecognition';

export interface GalleryCategory {
  id: string;
  name: string;
  photoKeys: string[];
}

export type GalleryCategoryDisplayMode = 'sections' | 'filter';

export function getCategoryPhotoKey(url: string): string {
  return normalizePhotoKey(url) || String(url || '').trim();
}

export function getCategoriesForPhoto(
  url: string,
  categories: GalleryCategory[]
): GalleryCategory[] {
  const key = getCategoryPhotoKey(url);
  if (!key || !Array.isArray(categories) || categories.length === 0) return [];
  return categories.filter((c) => Array.isArray(c.photoKeys) && c.photoKeys.includes(key));
}

export function getMediaForCategory(
  media: string[],
  category: GalleryCategory
): string[] {
  if (!Array.isArray(media) || !category || !Array.isArray(category.photoKeys)) return [];
  const keySet = new Set(category.photoKeys);
  return media.filter((url) => keySet.has(getCategoryPhotoKey(url)));
}

export function getUncategorizedMedia(
  media: string[],
  categories: GalleryCategory[]
): string[] {
  if (!Array.isArray(media)) return [];
  const assigned = new Set<string>();
  for (const cat of categories || []) {
    for (const k of cat.photoKeys || []) assigned.add(k);
  }
  return media.filter((url) => !assigned.has(getCategoryPhotoKey(url)));
}

// ============================================================================
// 1. Public Gallery Editorial Category Navigation Bar (Pic-Time Style)
// ============================================================================

export function GalleryCategoryBar({
  categories,
  activeCategoryId,
  displayMode,
  isDarkTheme,
  standalone = false,
  onSelectCategory
}: {
  categories: { id: string; name: string; count: number }[];
  activeCategoryId: string | null; // null = 'all' in filter mode
  displayMode: GalleryCategoryDisplayMode;
  isDarkTheme?: boolean;
  standalone?: boolean;
  onSelectCategory: (categoryId: string | null) => void;
}) {
  if (!categories || categories.length === 0) return null;

  return (
    <nav
      aria-label="Categorias da galeria"
      className={`flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar py-1 ${
        standalone ? 'mb-6 sm:mb-8' : ''
      }`}
    >
      {displayMode === 'filter' && (
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className={`relative pb-1.5 text-[13px] tracking-tight whitespace-nowrap transition-colors cursor-pointer shrink-0 border-b-[1.5px] ${
            activeCategoryId === null
              ? isDarkTheme
                ? 'text-white border-white font-medium'
                : 'text-zinc-900 border-zinc-900 font-medium'
              : isDarkTheme
                ? 'text-white/55 border-transparent hover:text-white/90 font-normal'
                : 'text-zinc-500 border-transparent hover:text-zinc-900 font-normal'
          }`}
        >
          Todas
        </button>
      )}

      {categories.map((cat) => {
        const isActive = activeCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`relative pb-1.5 text-[13px] tracking-tight whitespace-nowrap transition-colors cursor-pointer shrink-0 border-b-[1.5px] ${
              isActive
                ? isDarkTheme
                  ? 'text-white border-white font-medium'
                  : 'text-zinc-900 border-zinc-900 font-medium'
                : isDarkTheme
                  ? 'text-white/55 border-transparent hover:text-white/90 font-normal'
                  : 'text-zinc-500 border-transparent hover:text-zinc-900 font-normal'
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </nav>
  );
}

// ============================================================================
// 2. Photographer Editor Category Ribbon (Inside "Mídia" Tab)
// ============================================================================

export function EditorCategoryRibbon({
  categories,
  displayMode,
  activeFilter,
  totalMediaCount,
  uncategorizedCount,
  categoryCounts,
  selectedCount = 0,
  onSelectFilter,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onMoveCategory,
  onChangeDisplayMode
}: {
  categories: GalleryCategory[];
  displayMode: GalleryCategoryDisplayMode;
  activeFilter: string; // '__all__' | '__uncategorized__' | categoryId
  totalMediaCount: number;
  uncategorizedCount: number;
  categoryCounts: Record<string, number>;
  selectedCount?: number;
  onSelectFilter: (filterId: string) => void;
  onCreateCategory: (name: string) => void;
  onRenameCategory: (categoryId: string, newName: string) => void;
  onDeleteCategory: (categoryId: string) => void;
  onMoveCategory: (categoryId: string, direction: 'left' | 'right') => void;
  onChangeDisplayMode: (mode: GalleryCategoryDisplayMode) => void;
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [showModeInfo, setShowModeInfo] = useState(false);
  const createInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isCreating) {
      createInputRef.current?.focus();
    }
  }, [isCreating]);

  const handleCreateSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setIsCreating(false);
      return;
    }
    onCreateCategory(trimmed);
    setNewName('');
    setIsCreating(false);
  };

  const handleRenameSubmit = (catId: string) => {
    const trimmed = editDraft.trim();
    if (trimmed) {
      onRenameCategory(catId, trimmed);
    }
    setEditingId(null);
  };

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === activeFilter) || null,
    [categories, activeFilter]
  );

  const activeCatIndex = activeCategoryObj
    ? categories.findIndex((c) => c.id === activeCategoryObj.id)
    : -1;

  return (
    <div className="mb-6 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs space-y-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#D05634]" />
          <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-200">
            Categorias da Galeria
          </span>
          <span className="hidden sm:inline text-[11px] text-gray-400">
            · Dica: segure <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-zinc-800 rounded text-[10px] font-semibold text-gray-600 dark:text-zinc-300">Shift</kbd> + clique para selecionar várias fotos de uma vez
          </span>
        </div>

        {/* Display mode switch (only meaningful when there is at least 1 category) */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-gray-200/70 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => onChangeDisplayMode('sections')}
              title="Exibe todas as categorias em seções na página; clicar rola suavemente até a seção"
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                displayMode === 'sections'
                  ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 dark:text-zinc-400'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Rolar até seção</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeDisplayMode('filter')}
              title="Ao clicar na categoria, mostra somente as fotos daquela categoria na tela"
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                displayMode === 'filter'
                  ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 dark:text-zinc-400'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Somente categoria</span>
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal category tabs + New Category button */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectFilter('__all__')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border ${
            activeFilter === '__all__'
              ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white'
              : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
          }`}
        >
          <span>Todas</span>
          <span className="text-[10px] opacity-70 tabular-nums">{totalMediaCount}</span>
        </button>

        {categories.length > 0 && uncategorizedCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectFilter('__uncategorized__')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 border ${
              activeFilter === '__uncategorized__'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50/70 text-amber-800 border-amber-200/80 hover:border-amber-300'
            }`}
          >
            <span>Sem categoria</span>
            <span className="text-[10px] opacity-80 tabular-nums">{uncategorizedCount}</span>
          </button>
        )}

        {categories.map((cat) => {
          const isActive = activeFilter === cat.id;
          const count = categoryCounts[cat.id] || 0;
          const isEditing = editingId === cat.id;

          if (isEditing) {
            return (
              <div
                key={cat.id}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#D05634] bg-[#FFF8F5]"
              >
                <input
                  type="text"
                  autoFocus
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleRenameSubmit(cat.id);
                    } else if (e.key === 'Escape') {
                      setEditingId(null);
                    }
                  }}
                  className="w-32 text-xs bg-transparent text-gray-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleRenameSubmit(cat.id)}
                  className="p-0.5 text-[#D05634] hover:text-[#b84a2b] cursor-pointer"
                  title="Salvar nome"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                  title="Cancelar"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border ${
                isActive
                  ? 'bg-[#D05634] text-white border-[#D05634] shadow-xs'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-[#D05634]/50 hover:text-[#D05634] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`text-[10px] tabular-nums ${
                  isActive ? 'text-white/85' : 'text-gray-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        {isCreating ? (
          <form
            onSubmit={handleCreateSubmit}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D05634] bg-[#FFF8F5]"
          >
            <input
              ref={createInputRef}
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsCreating(false);
                  setNewName('');
                }
              }}
              placeholder="Ex: Cerimônia"
              className="w-36 text-xs bg-transparent text-gray-900 placeholder:text-gray-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-2 py-0.5 rounded bg-[#D05634] text-white text-[11px] font-semibold hover:bg-[#b84a2b] cursor-pointer whitespace-nowrap"
            >
              {selectedCount > 0 ? `Criar (+${selectedCount})` : 'Criar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setNewName('');
              }}
              className="p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#D05634] bg-[#FFF0EB] hover:bg-[#ffe3d9] border border-[#D05634]/20 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {selectedCount > 0 ? `Nova categoria (+${selectedCount})` : 'Nova categoria'}
            </span>
          </button>
        )}
      </div>

      {/* Active Category Management Sub-bar (rename / reorder / delete) */}
      {activeCategoryObj && (
        <div className="pt-2.5 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-gray-500">
            Visualizando <strong className="text-gray-900 dark:text-white">{activeCategoryObj.name}</strong> ({categoryCounts[activeCategoryObj.id] || 0}{' '}
            {(categoryCounts[activeCategoryObj.id] || 0) === 1 ? 'foto' : 'fotos'})
          </span>

          <div className="flex items-center gap-1.5">
            {categories.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={activeCatIndex <= 0}
                  onClick={() => onMoveCategory(activeCategoryObj.id, 'left')}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-35 cursor-pointer"
                  title="Mover categoria para esquerda"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activeCatIndex >= categories.length - 1}
                  onClick={() => onMoveCategory(activeCategoryObj.id, 'right')}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-35 cursor-pointer"
                  title="Mover categoria para direita"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingId(activeCategoryObj.id);
                setEditDraft(activeCategoryObj.name);
              }}
              className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1 cursor-pointer font-medium"
            >
              <Pencil className="w-3 h-3" />
              <span>Renomear</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteCategory(activeCategoryObj.id)}
              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center gap-1 cursor-pointer font-medium"
            >
              <Trash2 className="w-3 h-3" />
              <span>Excluir categoria</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. Bulk Category Assignment Dropdown (Top Toolbar + Floating Bar)
// ============================================================================

export function CategoryAssignMenu({
  categories,
  selectedCount,
  activeCategoryFilter,
  alignUp = false,
  onAssignToCategory,
  onCreateAndAssign,
  onRemoveFromCategory,
  onClearCategoriesFromSelection
}: {
  categories: GalleryCategory[];
  selectedCount: number;
  activeCategoryFilter: string;
  alignUp?: boolean;
  onAssignToCategory: (categoryId: string, replaceExisting: boolean) => void;
  onCreateAndAssign: (name: string) => void;
  onRemoveFromCategory?: (categoryId: string) => void;
  onClearCategoriesFromSelection: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [replaceMode, setReplaceMode] = useState(true);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) return;
    onCreateAndAssign(trimmed);
    setQuickName('');
    setOpen(false);
  };

  const activeCategoryObj =
    activeCategoryFilter !== '__all__' && activeCategoryFilter !== '__uncategorized__'
      ? categories.find((c) => c.id === activeCategoryFilter) || null
      : null;

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 bg-zinc-900 hover:bg-black text-white px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        <Tag className="w-3.5 h-3.5" />
        <span>Categoria ({selectedCount})</span>
      </button>

      {open && (
        <div
          className={`absolute ${
            alignUp ? 'bottom-full mb-2.5 left-0' : 'top-full mt-2 left-0'
          } w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-700 py-2.5 z-[135] animate-in fade-in duration-150`}
        >
          <div className="px-3.5 pb-2 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Atribuir {selectedCount} {selectedCount === 1 ? 'foto' : 'fotos'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[10px] text-gray-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceMode}
                onChange={(e) => setReplaceMode(e.target.checked)}
                className="accent-[#D05634] rounded cursor-pointer"
              />
              <span>Mover</span>
            </label>
          </div>

          <div className="max-h-52 overflow-y-auto py-1">
            {categories.length === 0 ? (
              <p className="px-3.5 py-2.5 text-xs text-gray-400">
                Nenhuma categoria criada ainda. Crie uma abaixo para atribuir agora mesmo:
              </p>
            ) : (
              categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onAssignToCategory(cat.id, replaceMode);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-gray-800 dark:text-zinc-100 hover:bg-[#FFF0EB] dark:hover:bg-zinc-800 hover:text-[#D05634] transition-colors cursor-pointer text-left"
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[10px] text-gray-400 tabular-nums shrink-0 ml-2">
                    {cat.photoKeys?.length || 0}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Inline quick create + assign */}
          <form
            onSubmit={handleQuickCreate}
            className="px-3 pt-2 pb-1.5 border-t border-gray-100 dark:border-zinc-800 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="+ Nova categoria..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
            />
            <button
              type="submit"
              disabled={!quickName.trim()}
              className="px-2.5 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer shrink-0 flex items-center gap-1"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Remove actions */}
          <div className="px-2 pt-1.5 mt-1 border-t border-gray-100 dark:border-zinc-800 space-y-0.5">
            {activeCategoryObj && onRemoveFromCategory && (
              <button
                type="button"
                onClick={() => {
                  onRemoveFromCategory(activeCategoryObj.id);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-medium text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                Remover de "{activeCategoryObj.name}"
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClearCategoriesFromSelection();
                setOpen(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-medium text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Retirar de todas as categorias
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
