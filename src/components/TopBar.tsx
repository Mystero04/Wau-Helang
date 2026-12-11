import type { WauModule } from '../lib/wauLogic';
import { MODULE_METADATA } from '../data/wauGuideData';

interface TopBarProps {
  activeGuideTab: Exclude<WauModule, 'identity' | 'off_topic'>;
  onSelectModule: (module: Exclude<WauModule, 'identity' | 'off_topic'>) => void;
  onNewSession: () => void;
}

export function TopBar({
  activeGuideTab,
  onSelectModule,
  onNewSession,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#F59E0B]/45 bg-[#FFFDF5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-serif text-2xl font-bold tracking-tight text-[#0F5E72] whitespace-nowrap shrink-0"
        >
          Helmi
        </a>

        {/* Zone 2: 5 concise single-line module links */}
        <nav
          aria-label="Wau Helang modules"
          className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#44403C]"
        >
          {MODULE_METADATA.map((item) => {
            const isActive = activeGuideTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F5E72] ${
                  isActive
                    ? 'text-[#0F5E72]'
                    : 'text-[#57534E] hover:text-[#0F5E72]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[14px] h-[3px] rounded-full bg-gradient-to-r from-[#B91C1C] to-[#F59E0B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewSession}
            className="min-h-[40px] px-5 py-2 text-xs font-semibold tracking-wide text-white bg-gradient-to-r from-[#B91C1C] to-[#D97706] rounded-full shadow-xs hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
          >
            New Session
          </button>
        </div>
      </div>
    </header>
  );
}
