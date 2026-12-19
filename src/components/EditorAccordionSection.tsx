import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface EditorAccordionSectionProps {
  title: string;
  icon?: React.ReactNode;
  summary?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function EditorAccordionSection({
  title,
  icon,
  summary,
  isOpen,
  onToggle,
  children,
}: EditorAccordionSectionProps) {
  return (
    <div className="border-b border-gray-100 dark:border-zinc-800 last:border-b-0 transition-colors">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full py-3.5 px-1 flex items-center justify-between gap-2 text-left hover:text-[#D05634] transition-colors cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <span
              className={`shrink-0 transition-colors ${
                isOpen
                  ? 'text-[#D05634]'
                  : 'text-gray-400 dark:text-zinc-500 group-hover:text-[#D05634]'
              }`}
            >
              {icon}
            </span>
          )}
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
        </div>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen
              ? 'rotate-180 text-[#D05634]'
              : 'text-gray-400 dark:text-zinc-500 group-hover:text-gray-700 dark:group-hover:text-zinc-300'
          }`}
        />
      </button>
      {isOpen && <div className="pb-4 pt-1 px-1 space-y-4">{children}</div>}
    </div>
  );
}
