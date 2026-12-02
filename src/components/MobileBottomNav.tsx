import React from 'react';
import { Home, Search, Calendar, Bookmark } from 'lucide-react';
import { motion } from 'motion/react';

interface MobileBottomNavProps {
  activeTab: 'home' | 'search' | 'schedule' | 'watchlist';
  bookmarkCount: number;
  onNavigateHome: () => void;
  onOpenSearch: () => void;
  onOpenSchedule: () => void;
  onOpenWatchlist: () => void;
}

// Floating dock: the shadow is the one place elevation is allowed, because the
// bar physically sits above the page content.
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  bookmarkCount,
  onNavigateHome,
  onOpenSearch,
  onOpenSchedule,
  onOpenWatchlist,
}) => {
  const items = [
    { id: 'home', label: 'Beranda', icon: Home, onClick: onNavigateHome, title: 'Beranda' },
    { id: 'search', label: 'Cari', icon: Search, onClick: onOpenSearch, title: 'Cari Donghua' },
    { id: 'schedule', label: 'Jadwal', icon: Calendar, onClick: onOpenSchedule, title: 'Jadwal Rilis' },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark, onClick: onOpenWatchlist, title: 'Watchlist & Riwayat' },
  ] as const;

  return (
    <nav
      id="mobile-bottom-nav"
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto rounded-card bg-surface border border-line shadow-lg px-2 py-1.5 flex items-center justify-around">
        {items.map(({ id, label, icon: Icon, onClick, title }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={onClick}
              className={`relative flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-btn transition-colors cursor-pointer select-none active:scale-95 ${
                active ? 'text-accent-soft font-bold' : 'text-mute hover:text-ink'
              }`}
              title={title}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute -top-1 w-6 h-1 rounded-full bg-accent"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative p-1">
                <Icon className="w-5 h-5" />
                {id === 'watchlist' && bookmarkCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[9px] font-black flex items-center justify-center">
                    {bookmarkCount > 99 ? '99+' : bookmarkCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] tracking-tight leading-none mt-1">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
