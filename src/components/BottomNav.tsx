import { Bookmark, BookOpen, Clock, Sun } from 'lucide-react';
import type { AppTab } from '../types/liturgy';

interface BottomNavProps {
  activeTab: AppTab;
  vocabCount: number;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'today', label: 'Today', Icon: Sun },
  { id: 'hours', label: 'Hours', Icon: Clock },
  { id: 'mass', label: 'Mass', Icon: BookOpen },
  { id: 'vocab', label: 'Vocab', Icon: Bookmark },
];

export function BottomNav({ activeTab, vocabCount, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-40 border-t backdrop-blur-md pb-safe"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--reader-bg) 92%, transparent)',
        borderColor: 'var(--reader-border)',
      }}
    >
      <div className="grid grid-cols-4 h-[60px]">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--reader-rubric)]"
              style={{
                color: isActive ? 'var(--reader-rubric)' : 'var(--reader-secondary)',
              }}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.2 : 1.75} />
                {id === 'vocab' && vocabCount > 0 && (
                  <span
                    className="absolute -top-1 -right-2.5 text-[10px] leading-none font-semibold tabular-nums"
                    style={{ color: 'var(--reader-rubric)' }}
                  >
                    {vocabCount > 99 ? '99+' : vocabCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {label === 'Vocab' ? 'Vocab & More' : label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
