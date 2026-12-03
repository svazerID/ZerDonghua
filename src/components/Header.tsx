import React, { useState, useEffect } from 'react';
import { Search, Bookmark, Calendar, Sparkles, Film, Flame, Menu, X, Sun, Moon, Download } from 'lucide-react';
import { ZerDonghuaLogo } from './ZerDonghuaLogo';
import { useCanInstall, promptInstall } from '../lib/installPrompt';
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT } from '../lib/site';
import { AnimatePresence, motion } from 'motion/react';

// Keeps the browser/PWA status bar color on the app's theme.
const syncThemeColor = (dark: boolean) => {
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute('content', dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT));
};

const NAV_ITEMS = [
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'popular', label: 'Populer' },
  { id: 'latest', label: 'Update Terbaru' }
];

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenWatchlist: () => void;
  onOpenSchedule: () => void;
  onSelectGenre: (genre: string) => void;
  bookmarkCount: number;
  activeSection: string;
  onNavigateSection: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenWatchlist,
  onOpenSchedule,
  onOpenSearch,
  bookmarkCount,
  activeSection,
  onNavigateSection
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const canInstall = useCanInstall();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    const dark = document.documentElement.classList.contains('dark');
    setIsDark(dark);
    syncThemeColor(dark);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    syncThemeColor(next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  };

  return (
    <header
      id="main-header"
      className={`fixed top-0 left-0 right-0 z-40 bg-canvas transition-all duration-300 ${
        isScrolled ? 'py-3 border-b border-line' : 'py-4 sm:py-5 border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Logo Branding */}
        <div className="flex items-center gap-6 min-w-0">
          <button
            onClick={() => onNavigateSection('spotlight')}
            className="text-left cursor-pointer rounded-btn min-w-0"
            title="ZerDonghua Home"
          >
            {/* Tagline only fits next to the action cluster on wide screens;
                on a 350px phone it collided with the search button. */}
            <ZerDonghuaLogo
              size="md"
              showBadge={false}
              className="[&>div>p]:hidden sm:[&>div>p]:block"
            />
          </button>

          {/* Desktop Navigation Links: an underline marks the section, not a filled pill. */}
          <nav className="hidden md:flex items-center gap-5">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigateSection(item.id)}
                  className={`relative py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'text-ink' : 'text-mute hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-indicator"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
            <button
              onClick={onOpenSchedule}
              className="py-1 text-xs font-semibold text-mute hover:text-ink transition-colors cursor-pointer"
            >
              Jadwal Rilis
            </button>
          </nav>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Theme Toggle (desktop only — mobile toggle lives in the drawer) */}
          <button
            onClick={toggleTheme}
            className="hidden md:flex p-2.5 items-center justify-center rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink transition-colors cursor-pointer"
            title={isDark ? 'Mode Terang' : 'Mode Gelap'}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Quick Search Button */}
          <button
            id="header-search-btn"
            onClick={onOpenSearch}
            className="flex items-center gap-3 px-3.5 sm:px-4 py-2 rounded-btn border border-line hover:border-line-strong text-ink text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 text-accent-soft" />
            <span className="hidden sm:inline text-mute">Cari judul donghua...</span>
            <kbd className="hidden lg:inline-flex px-1.5 py-0.5 text-[10px] font-semibold text-mute border border-line rounded-[4px]">
              Ctrl+K
            </kbd>
          </button>

          {/* Schedule Button (Mobile/Tablet quick icon) — hidden on tiny
              phones: the bottom dock already has Jadwal, and the extra icon
              squeezed the wordmark against the search box at 350px. */}
          <button
            onClick={onOpenSchedule}
            className="hidden min-[380px]:flex md:hidden p-2.5 rounded-btn border border-line text-ok hover:border-line-strong transition-colors cursor-pointer"
            title="Jadwal Rilis Donghua"
          >
            <Calendar className="w-4 h-4" />
          </button>

          {/* Watchlist / Bookmarks */}
          <button
            id="header-watchlist-btn"
            onClick={onOpenWatchlist}
            className="relative p-2.5 sm:px-3.5 sm:py-2 rounded-btn border border-line hover:border-line-strong text-ink flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer"
            title="Daftar Simpan & Riwayat"
          >
            <Bookmark className="w-4 h-4 text-accent-soft" />
            <span className="hidden sm:inline">Bookmark</span>
            {bookmarkCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-accent text-white">
                {bookmarkCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2.5 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="md:hidden bg-surface border-b border-line px-4 py-4 space-y-1"
        >
          <button
            onClick={() => {
              onNavigateSection('spotlight');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-accent-soft" /> Spotlight Unggulan
          </button>
          <button
            onClick={() => {
              onNavigateSection('popular');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
          >
            <Flame className="w-4 h-4 text-warn" /> Populer Hari Ini
          </button>
          <button
            onClick={() => {
              onNavigateSection('latest');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
          >
            <Film className="w-4 h-4 text-accent-soft" /> Update Episode Terbaru
          </button>
          <button
            onClick={() => {
              onOpenSchedule();
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
          >
            <Calendar className="w-4 h-4 text-ok" /> Jadwal Rilis Mingguan
          </button>
          <button
            onClick={toggleTheme}
            className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
          >
            {isDark ? <Sun className="w-4 h-4 text-warn" /> : <Moon className="w-4 h-4 text-accent-soft" />}
            {isDark ? 'Mode Terang' : 'Mode Gelap'}
          </button>
          {/* Only shown when the browser reports the PWA as installable */}
          {canInstall && (
            <button
              onClick={() => {
                promptInstall();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-btn text-sm font-semibold text-sub hover:text-ink hover:bg-elevated flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-accent-soft" /> Instal Aplikasi
            </button>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </header>
  );
};
