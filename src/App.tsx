'use client';

import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { SpotlightHero } from './components/SpotlightHero';
import { GenreBar } from './components/GenreBar';
import { FeaturedRail } from './components/FeaturedRail';
import { ContinueWatchingSection } from './components/ContinueWatchingSection';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Reveal } from './components/Reveal';
const WeeklySchedule = lazy(() => import('./components/WeeklySchedule').then(m => ({ default: m.WeeklySchedule })));
const WatchlistDrawer = lazy(() => import('./components/WatchlistDrawer').then(m => ({ default: m.WatchlistDrawer })));
// Detail / watch / search are imported eagerly: React.lazy does not render on
// the server, so a lazily-loaded view would come back as an empty fallback in
// the deep-link HTML — the exact problem this route exists to fix.
import { DetailsModal } from './components/DetailsModal';
import { WatchModal } from './components/WatchModal';
import { SearchModal } from './components/SearchModal';
// Below-the-fold sections are code-split so the initial bundle stays light.
const HomeScheduleSection = lazy(() => import('./components/HomeScheduleSection').then(m => ({ default: m.HomeScheduleSection })));
const HomeGenreShowcase = lazy(() => import('./components/HomeGenreShowcase').then(m => ({ default: m.HomeGenreShowcase })));
const GenreRailSection = lazy(() => import('./components/GenreRailSection').then(m => ({ default: m.GenreRailSection })));
const PopularSliderSection = lazy(() => import('./components/PopularSliderSection').then(m => ({ default: m.PopularSliderSection })));
const OngoingSliderSection = lazy(() => import('./components/OngoingSliderSection').then(m => ({ default: m.OngoingSliderSection })));
const LatestUpdatedSection = lazy(() => import('./components/LatestUpdatedSection').then(m => ({ default: m.LatestUpdatedSection })));
const PortalStatsBanner = lazy(() => import('./components/PortalStatsBanner').then(m => ({ default: m.PortalStatsBanner })));
const Footer = lazy(() => import('./components/Footer').then(m => ({ default: m.Footer })));
import { donghuaApi } from './services/donghuaApi';
import { viewKindForSlug } from './lib/routing';
import {
  DonghuaHomeData,
  DonghuaCardItem,
  BookmarkEntry,
  WatchHistoryEntry
} from './types';
import { Sparkles, Film, Flame, AlertCircle, RefreshCw } from 'lucide-react';
import { MotionConfig, AnimatePresence } from 'motion/react';

// View rendered by the server for a deep link (/<slug>/ and /?s=), so the
// page shows content before JS runs. The same component is used by the
// client modal when the user navigates in-app.
export type InitialView =
  | { kind: 'detail'; slug: string; data: any }
  | { kind: 'watch'; slug: string; data: any }
  | { kind: 'search'; query: string; data: any };

export function App({
  initialHomeData,
  initialView
}: {
  initialHomeData?: DonghuaHomeData | null;
  initialView?: InitialView | null;
}) {
  // Home Data State
  const [homeData, setHomeData] = useState<DonghuaHomeData | null>(initialHomeData ?? null);
  const [loading, setLoading] = useState<boolean>(!initialHomeData);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  // Genre filtering state
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [genreResults, setGenreResults] = useState<DonghuaCardItem[] | null>(null);
  const [genreLoading, setGenreLoading] = useState<boolean>(false);

  // Modals & Navigation State
  const [searchOpen, setSearchOpen] = useState<boolean>(
    initialView?.kind === 'search'
  );
  const [watchlistOpen, setWatchlistOpen] = useState<boolean>(false);
  const [scheduleOpen, setScheduleOpen] = useState<boolean>(false);

  const [detailSlug, setDetailSlug] = useState<string | null>(
    initialView?.kind === 'detail' ? initialView.slug : null
  );
  const [watchSlug, setWatchSlug] = useState<string | null>(
    initialView?.kind === 'watch' ? initialView.slug : null
  );
  const [watchTitle, setWatchTitle] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState<string>(
    initialView?.kind === 'search' ? initialView.query : ''
  );

  const [activeSection, setActiveSection] = useState<string>('spotlight');

  // Local Storage: Bookmarks
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => {
    try {
      const saved = localStorage.getItem('donghub_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Local Storage: Watch History
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('donghub_watch_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync Bookmarks to Local Storage
  useEffect(() => {
    try {
      localStorage.setItem('donghub_bookmarks', JSON.stringify(bookmarks));
    } catch (e) {
      console.warn('Failed to save bookmarks:', e);
    }
  }, [bookmarks]);

  // Sync Watch History to Local Storage
  useEffect(() => {
    try {
      localStorage.setItem('donghub_watch_history', JSON.stringify(watchHistory));
    } catch (e) {
      console.warn('Failed to save history:', e);
    }
  }, [watchHistory]);

  // Unified Memoized Home Data Fetcher
  const fetchHomeData = useCallback(async (forceRefresh = false) => {
    if (isFetchingRef.current && !forceRefresh) return;
    isFetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const data = await donghuaApi.getHome(forceRefresh);
      setHomeData(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load donghua home data:', err);
      setError('Gagal memuat data dari server ZerDonghua. Silakan periksa koneksi atau coba lagi.');
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Single mount effect ensuring no redundant calls
  useEffect(() => {
    if (initialHomeData) return; // SSR already provided the data
    let isMounted = true;
    fetchHomeData().catch(() => {
      if (isMounted) {
        console.warn('Initial home fetch finished with issues');
      }
    });
    return () => {
      isMounted = false;
    };
  }, [fetchHomeData, initialHomeData]);

  // Handle Genre selection & scraping
  const handleSelectGenre = (genreSlug: string | null) => {
    setSelectedGenre(genreSlug);
    if (!genreSlug) {
      setGenreResults(null);
      return;
    }

    setGenreLoading(true);
    donghuaApi
      .getDonghuaByGenre(genreSlug)
      .then((res) => {
        setGenreResults(res.results || []);
      })
      .catch((err) => {
        console.error('Failed to fetch genre results:', err);
      })
      .finally(() => setGenreLoading(false));
  };

  // Bookmark Toggle
  const handleToggleBookmark = (item: DonghuaCardItem) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.slug === item.slug);
      if (exists) {
        return prev.filter((b) => b.slug !== item.slug);
      } else {
        return [
          {
            slug: item.slug,
            title: item.title,
            cover: item.cover,
            type: item.type,
            status: item.status,
            latestEpisode: item.episode,
            addedAt: Date.now()
          },
          ...prev
        ];
      }
    });
  };

  const isBookmarked = (slug: string) => {
    return bookmarks.some((b) => b.slug === slug);
  };

  // Watch History Record. Called by WatchModal only after the user presses
  // play, so merely opening an episode never fills the history.
  const handleSaveHistory = (entry: {
    slug: string;
    seriesSlug?: string;
    title: string;
    seriesTitle: string;
    cover: string;
    episodeNumber: string;
  }) => {
    const seriesSlug = entry.seriesSlug || entry.slug.replace(/-episode-\d+.*$/i, '');
    setWatchHistory((prev) => {
      // Same episode reached via a different slug is still one entry.
      const filtered = prev.filter(
        (h) =>
          !(
            (h.seriesSlug || h.slug.replace(/-episode-\d+.*$/i, '')) === seriesSlug &&
            h.episodeNumber === entry.episodeNumber
          )
      );
      return [
        {
          ...entry,
          seriesSlug,
          watchedAt: Date.now(),
          progressPercent: 0
        },
        ...filtered
      ].slice(0, 20); // Keep max 20 history items
    });
  };

  const handleRemoveBookmark = (slug: string) => {
    setBookmarks((prev) => prev.filter((b) => b.slug !== slug));
  };

  const handleRemoveHistory = (slug: string) => {
    setWatchHistory((prev) => prev.filter((h) => h.slug !== slug));
  };

  const handleClearHistory = () => {
    setWatchHistory([]);
  };

  // --- URL routing -------------------------------------------------------
  // Every view has a real URL, so the phone/browser back button steps back
  // through views instead of exiting the app:
  //   detail : /<series-slug>/
  //   stream : /<episode-slug>/  (e.g. tales-of-herding-gods-episode-01-...)
  //   search : /?s=<query>      (query itself is synced via replaceState
  //             while typing, so typing never adds history entries)
  // Views are opened with pushState and closed with history.back() when the
  // entry was pushed by the app; a deep-linked view (no app entry) closes
  // with replaceState('/') so back still leaves to the referrer, not to the
  // view again. popstate restores the view from the URL + the entry's
  // state.view (state wins over the slug pattern, because a watch opened
  // from a bare series slug has a detail-looking URL).
  const cleanSlug = (raw: string) =>
    raw
      .replace(/^https?:\/\/[^/]+\//, '')
      .replace(/^(?:seri\/|series\/)/, '')
      .replace(/\/+$/, '');

  const applyUrlToState = useCallback(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const pathSlug = decodeURIComponent(url.pathname.replace(/^\/+|\/+$/g, ''));
    const sParam = url.searchParams.get('s');
    const view = (window.history.state as any)?.view as string | undefined;

    if (view === 'search' || (pathSlug === '' && sParam !== null)) {
      setDetailSlug(null);
      setWatchSlug(null);
      setWatchTitle(undefined);
      setSearchQuery(sParam || '');
      setSearchOpen(true);
      return;
    }
    setSearchOpen(false);
    if (!pathSlug) {
      setDetailSlug(null);
      setWatchSlug(null);
      setWatchTitle(undefined);
      return;
    }
    if (view === 'watch' || (view === undefined && /-episode-\d+/i.test(pathSlug))) {
      setDetailSlug(null);
      setWatchSlug(pathSlug);
      setWatchTitle(undefined);
    } else {
      setWatchSlug(null);
      setWatchTitle(undefined);
      setDetailSlug(pathSlug);
    }
  }, []);

  // Deep link on first load (SSR renders home, client opens the view).
  useEffect(() => {
    applyUrlToState();
  }, [applyUrlToState]);

  // Back / forward buttons.
  useEffect(() => {
    window.addEventListener('popstate', applyUrlToState);
    return () => window.removeEventListener('popstate', applyUrlToState);
  }, [applyUrlToState]);

  const isAppNavEntry = () =>
    typeof window !== 'undefined' && (window.history.state as any)?.appNav === true;

  const handleCloseDetail = () => {
    if (isAppNavEntry()) {
      window.history.back();
    } else {
      setDetailSlug(null);
      window.history.replaceState(null, '', '/');
    }
  };

  const handleCloseWatch = () => {
    if (isAppNavEntry()) {
      window.history.back();
    } else {
      setWatchSlug(null);
      window.history.replaceState(null, '', '/');
    }
  };

  const handleCloseSearch = () => {
    if (isAppNavEntry()) {
      window.history.back();
    } else {
      setSearchOpen(false);
      window.history.replaceState(null, '', '/');
    }
  };

  // Navigation & Watch triggers
  const handleOpenDetail = (slug: string) => {
    const clean = cleanSlug(slug);
    if (!clean) return;
    setSearchOpen(false);
    setScheduleOpen(false);
    setWatchlistOpen(false);
    setWatchSlug(null);
    setWatchTitle(undefined);
    setDetailSlug(clean);
    window.history.pushState({ appNav: true, view: 'detail' }, '', `/${clean}/`);
  };

  const handleOpenSearch = () => {
    if (searchOpen) return;
    setScheduleOpen(false);
    setWatchlistOpen(false);
    setDetailSlug(null);
    setWatchSlug(null);
    setWatchTitle(undefined);
    setSearchQuery('');
    setSearchOpen(true);
    // Push the current URL as the search entry; typing then replaceStates
    // it to /?s=<query>, so back always lands on the view below in one tap.
    window.history.pushState(
      { appNav: true, view: 'search' },
      '',
      window.location.pathname + window.location.search
    );
  };

  const handleWatch = (itemOrSlug: DonghuaCardItem | string, title?: string) => {
    // Use item.link (episode URL) for direct watch, NOT item.slug which is
    // the series slug (used for detail modal). Episode links let the watch
    // modal resolve the correct stream + prev/next navigation.
    const raw =
      typeof itemOrSlug === 'string' ? itemOrSlug : itemOrSlug.link || itemOrSlug.slug;
    const clean = cleanSlug(raw);
    if (!clean) return;
    setSearchOpen(false);
    setScheduleOpen(false);
    setWatchlistOpen(false);
    setDetailSlug(null);
    setWatchSlug(clean);
    setWatchTitle(title ?? (typeof itemOrSlug === 'object' ? itemOrSlug.title : undefined));
    window.history.pushState({ appNav: true, view: 'watch' }, '', `/${clean}/`);
  };

  const handleNavigateSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNavigateHome = () => {
    setSelectedGenre(null);
    setGenreResults(null);
    setDetailSlug(null);
    setWatchSlug(null);
    setSearchOpen(false);
    setActiveSection('spotlight');
    if (window.location.pathname !== '/' || window.location.search) {
      window.history.pushState({ appNav: true, view: 'home' }, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-canvas text-ink flex flex-col selection:bg-accent selection:text-white relative">
      {/* Main Header */}
      <Header        onOpenSearch={handleOpenSearch}
        onOpenWatchlist={() => setWatchlistOpen(true)}
        onOpenSchedule={() => setScheduleOpen(true)}
        onSelectGenre={handleSelectGenre}
        bookmarkCount={bookmarks.length}
        activeSection={activeSection}
        onNavigateSection={handleNavigateSection}
      />

      {/* Main App Content Body */}
      <main className="flex-1 z-10 pb-24 md:pb-0">
        {loading && !homeData ? (
          <div className="py-48 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 rounded-full border-4 border-accent border-t-transparent animate-spin" />
            <p className="text-sm font-semibold text-mute">
              Memuat katalog ZerDonghua...
            </p>
          </div>
        ) : error && !homeData ? (
          <div className="py-32 max-w-lg mx-auto px-4 text-center space-y-4">
            <div className="w-16 h-16 rounded-card bg-bad/10 border border-bad/20 text-bad flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-ink">Gagal Memuat Data</h3>
            <p className="text-sm text-mute">{error}</p>
            <button
              onClick={() => fetchHomeData(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-btn bg-accent hover:bg-accent active:scale-95 text-white font-bold text-sm transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <>
            {/* Spotlight Hero Carousel */}
            {homeData?.recommendations && homeData.recommendations.length > 0 && !selectedGenre && (
              <SpotlightHero
                recommendations={homeData.recommendations}
                onOpenDetail={handleOpenDetail}
                onWatch={handleWatch}
                onToggleBookmark={handleToggleBookmark}
                isBookmarked={isBookmarked}
              />
            )}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-6">
              {/* Genre Bar Filter */}
              {homeData?.genres && homeData.genres.length > 0 && (
                <GenreBar
                  genres={homeData.genres}
                  selectedGenre={selectedGenre}
                  onSelectGenre={handleSelectGenre}
                />
              )}

              {/* Genre Filter Results View if Selected: Rich Dynamic In-Home Genre Showcase */}
              {selectedGenre && (
                <Suspense fallback={null}>
                  <HomeGenreShowcase
                    selectedGenre={selectedGenre}
                    genres={homeData?.genres || []}
                    onSelectGenre={handleSelectGenre}
                    onSelect={(item) => handleOpenDetail(item.slug)}
                    onWatch={(item) => handleWatch(item.slug, item.title)}
                    onToggleBookmark={handleToggleBookmark}
                    isBookmarked={isBookmarked}
                  />
                </Suspense>
              )}

              {!selectedGenre && (
                <Suspense fallback={<div className="h-48" />}>
                <div className="space-y-8 sm:space-y-12">
                  {/* Continue Watching Section */}
                  <Reveal delay={0}>
                    <ContinueWatchingSection
                      history={watchHistory}
                      onResume={(item) => handleWatch(item.slug, item.title)}
                      onRemove={handleRemoveHistory}
                      onClear={handleClearHistory}
                    />
                  </Reveal>

                  {/* Curated Recommendations Masterpiece Rail (Slide ke samping) */}
                  {homeData?.recommendations && homeData.recommendations.length > 0 && (
                    <Reveal delay={0.04}>
                      <FeaturedRail
                        recommendations={homeData.recommendations}
                        onSelect={handleOpenDetail}
                        onWatch={handleWatch}
                        onToggleBookmark={handleToggleBookmark}
                        isBookmarked={isBookmarked}
                      />
                    </Reveal>
                  )}

                  {/* In-Page Interactive Daily Release Schedule */}
                  <Reveal delay={0.08}>
                    <HomeScheduleSection
                      onSelect={handleOpenDetail}
                      onWatch={handleWatch}
                      onToggleBookmark={handleToggleBookmark}
                      isBookmarked={isBookmarked}
                    />
                  </Reveal>

                  {/* Popular & Trending Rankings (Multi-Timeframe Top 10) */}
                  {homeData?.popularToday && homeData.popularToday.length > 0 && (
                    <Reveal delay={0.12}>
                      <PopularSliderSection
                        popularToday={homeData.popularToday}
                        donghuaPopular={homeData.donghuaPopular}
                        onSelect={(item) => handleOpenDetail(item.slug)}
                        onWatch={handleWatch}
                        onToggleBookmark={handleToggleBookmark}
                        isBookmarked={isBookmarked}
                      />
                    </Reveal>
                  )}

                  {/* Sedang Tayang (Ongoing Series Showcase) */}
                  {homeData?.donghuaBaru && homeData.donghuaBaru.length > 0 && (
                    <Reveal delay={0.16}>
                      <OngoingSliderSection
                        donghuaBaru={homeData.donghuaBaru}
                        onSelect={(item) => handleOpenDetail(item.slug)}
                        onWatch={handleWatch}
                        onToggleBookmark={handleToggleBookmark}
                        isBookmarked={isBookmarked}
                      />
                    </Reveal>
                  )}

                  {/* Latest Released Episodes Feed */}
                  {homeData?.latestRelease && homeData.latestRelease.length > 0 && (
                    <Reveal delay={0.16}>
                      <LatestUpdatedSection
                        latestRelease={homeData.latestRelease}
                        onSelect={(item) => handleOpenDetail(item.slug)}
                        onWatch={handleWatch}
                        onToggleBookmark={handleToggleBookmark}
                        isBookmarked={isBookmarked}
                      />
                    </Reveal>
                  )}

                  {/* Rail terpisah per genre — slider kartu + panah prev/next */}
                  {['action', 'cultivation', 'fantasy', 'isekai'].map((slug) => (
                    <Suspense key={slug} fallback={<div className="h-48" />}>
                      <Reveal delay={0.16}>
                        <GenreRailSection
                          genreSlug={slug}
                          onSelect={(item) => handleOpenDetail(item.slug)}
                          onWatch={(item) => handleWatch(item.slug, item.title)}
                          onToggleBookmark={handleToggleBookmark}
                          isBookmarked={isBookmarked}
                        />
                      </Reveal>
                    </Suspense>
                  ))}

                  {/* Portal Status & Quality Features Banner */}
                  <Reveal delay={0.16}>
                    <PortalStatsBanner
                      onOpenSchedule={() => setScheduleOpen(true)}
                      totalGenres={homeData?.genres?.length || 26}
                    />
                  </Reveal>
                </div>
                </Suspense>
              )}
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <Suspense fallback={null}>
        <Reveal>
          <Footer
            genres={homeData?.genres || []}
            onSelectGenre={handleSelectGenre}
            onOpenSchedule={() => setScheduleOpen(true)}
          />
        </Reveal>
      </Suspense>

      {/* Interactive Modals */}
      <Suspense fallback={null}>
        <SearchModal
          isOpen={searchOpen}
          initialQuery={searchQuery}
          initialData={
            initialView?.kind === 'search' &&
            initialView.query.trim().toLowerCase() === searchQuery.trim().toLowerCase()
              ? initialView.data
              : undefined
          }
          onClose={handleCloseSearch}
          onSelectDetail={handleOpenDetail}
          onWatch={handleWatch}
        />

        <WeeklySchedule
          isOpen={scheduleOpen}
          onClose={() => setScheduleOpen(false)}
          onSelect={handleOpenDetail}
          onWatch={handleWatch}
        />

        <WatchlistDrawer
          isOpen={watchlistOpen}
          onClose={() => setWatchlistOpen(false)}
          bookmarks={bookmarks}
          history={watchHistory}
          onSelectDetail={handleOpenDetail}
          onWatch={handleWatch}
          onRemoveBookmark={handleRemoveBookmark}
          onRemoveHistory={handleRemoveHistory}
          onClearHistory={handleClearHistory}
        />

        <AnimatePresence>
          {detailSlug && (
            <DetailsModal
              key="details"
              slug={detailSlug}
              initialData={
                initialView?.kind === 'detail' && initialView.slug === detailSlug
                  ? initialView.data
                  : undefined
              }
              onClose={handleCloseDetail}
              onWatchEpisode={(epSlug, title) => handleWatch(epSlug, title)}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={isBookmarked}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {watchSlug && (
            <WatchModal
              key="watch"
              slug={watchSlug}
              initialData={
                initialView?.kind === 'watch' && initialView.slug === watchSlug
                  ? initialView.data
                  : undefined
              }
              initialTitle={watchTitle}
              onClose={handleCloseWatch}
              onOpenDetail={handleOpenDetail}
              onPlayEpisode={(epSlug, title) => handleWatch(epSlug, title)}
              onSaveHistory={handleSaveHistory}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Floating Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={
          searchOpen
            ? 'search'
            : scheduleOpen
            ? 'schedule'
            : watchlistOpen
            ? 'watchlist'
            : 'home'
        }
        bookmarkCount={bookmarks.length}
        onNavigateHome={handleNavigateHome}
        onOpenSearch={handleOpenSearch}
        onOpenSchedule={() => {
          setSearchOpen(false);
          setWatchlistOpen(false);
          setScheduleOpen(true);
        }}
        onOpenWatchlist={() => {
          setSearchOpen(false);
          setScheduleOpen(false);
          setWatchlistOpen(true);
        }}
      />
    </div>
    </MotionConfig>
  );
}

export default App;
