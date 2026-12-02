import React, { useState, useEffect, useRef } from 'react';
import { SafeImage as Image } from './SafeImage';
import { Search, X, Flame, Play } from 'lucide-react';
import { DonghuaCardItem } from '../types';
import { donghuaApi } from '../services/donghuaApi';
import { AnimatePresence, motion } from 'motion/react';

interface SearchModalProps {
  isOpen: boolean;
  // Query the modal should open with (from the /?s= deep link or a
  // back/forward restore). Read only when the modal opens, never while
  // the user is typing, so typing is never clobbered by a re-render.
  initialQuery?: string;
  // Results already fetched by the server for /?s=; used once for the
  // matching query instead of re-fetching the same thing on mount.
  initialData?: { results?: DonghuaCardItem[] } | null;
  onClose: () => void;
  onSelectDetail: (slug: string) => void;
  onWatch: (slug: string, title?: string) => void;
}

const TRENDING_SEARCHES = [
  'Battle Through the Heavens',
  'Perfect World',
  'Renegade Immortal',
  'Soul Land',
  'Throne of Seal',
  'Swallowed Star',
  'Shrouding the Heavens',
  'The Great Ruler'
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  initialQuery,
  initialData,
  onClose,
  onSelectDetail,
  onWatch
}) => {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [results, setResults] = useState<DonghuaCardItem[]>(initialData?.results ?? []);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Query whose results came from the server (may legitimately be empty);
  // its first debounced fetch is skipped so the server-rendered list stands.
  const seededQuery = useRef<string | null>(
    initialData ? (initialQuery ?? '').trim().toLowerCase() : null
  );

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- initialQuery
      // is intentionally read on open only (see prop comment).
      setQuery(initialQuery || '');
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // Toggle search
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      if (!isOpen) return;
      if (seededQuery.current === query.trim().toLowerCase()) {
        // Server already rendered the results for this exact query (empty is
        // a valid result too); fetch once more only on a later keystroke.
        seededQuery.current = null;
        setLoading(false);
        return;
      }
      // Keep the URL in sync with the query via replaceState (never
      // pushState): typing must not add history entries, or one back
      // tap would only undo one keystroke instead of closing search.
      window.history.replaceState(
        { appNav: true, view: 'search' },
        '',
        query.trim() ? `/?s=${encodeURIComponent(query.trim())}` : '/'
      );
      donghuaApi
        .search(query.trim())
        .then((res) => {
          setResults(res.results || []);
        })
        .catch((err) => {
          console.error('Search error:', err);
          setResults([]);
        })
        .finally(() => setLoading(false));
    }, 400);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
    <motion.div
      id="search-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-canvas/90 flex items-start justify-center pt-16 sm:pt-24 px-4 pb-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-card bg-surface border border-line shadow-lg overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-line bg-surface flex items-center gap-3">
          <Search className="w-5 h-5 text-accent-soft shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul donghua (contoh: Perfect World, BTTH, Xian Ni)..."
            className="flex-1 bg-transparent text-ink placeholder-faint text-sm sm:text-base focus:outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-btn text-faint hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded-btn border border-line text-mute hover:text-ink text-xs font-semibold cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Trending Searches Suggestions */}
        {!query && (
          <div className="p-4 border-b border-line bg-elevated space-y-2">
            <span className="text-xs font-bold text-mute uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-warn" />
              Pencarian Populer
            </span>
            <div className="flex flex-wrap gap-2">
              {TRENDING_SEARCHES.map((k) => (
                <button
                  key={k}
                  onClick={() => setQuery(k)}
                  className="px-3 py-1.5 rounded-full border border-line text-mute hover:text-ink hover:border-line-strong text-xs transition-colors cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-3 sm:p-4 divide-y divide-line space-y-1">
          {loading ? (
            <div className="py-12 text-center text-mute space-y-2">
              <div className="w-6 h-6 rounded-full border-2 border-accent-soft border-t-transparent animate-spin mx-auto" />
              <p className="text-xs">Mencari judul donghua...</p>
            </div>
          ) : results.length > 0 ? (
            results.map((item) => (
              <div
                key={item.slug}
                onClick={() => {
                  // No onClose(): App's handleOpenDetail closes search
                  // itself and pushes the detail URL, so back returns
                  // to this search instead of skipping it.
                  onSelectDetail(item.slug);
                }}
                className="group p-2.5 rounded-btn hover:bg-elevated flex items-center justify-between gap-3 cursor-pointer transition-colors border border-transparent hover:border-line"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.cover && (
                    <div className="relative w-12 h-16 rounded-btn overflow-hidden shrink-0 bg-canvas border border-line">
                      <Image
                        src={item.cover}
                        alt={item.title}
                        fill
                        loading="lazy"
                        decoding="async"
                        sizes="48px"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-semibold text-ink group-hover:text-accent-soft transition-colors truncate">
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-2 text-[10px] text-mute">
                      {item.type && (
                        <span className="px-1.5 py-0.2 rounded bg-accent/20 text-accent-soft border border-accent-soft/40">
                          {item.type}
                        </span>
                      )}
                      {item.episode && (
                        <span className="text-ok font-semibold">{item.episode}</span>
                      )}
                      {item.subStatus && (
                        <span className="text-mute">{item.subStatus}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onWatch(item.slug, item.title);
                    }}
                    className="p-2 rounded-btn bg-accent text-white transition-opacity hover:opacity-90 cursor-pointer"
                    title="Nonton Sekarang"
                  >
                    <Play className="w-4 h-4 fill-white text-white ml-0.5" />
                  </button>
                </div>
              </div>
            ))
          ) : query ? (
            <div className="p-8 text-center text-mute text-sm space-y-2">
              <p>Tidak ada donghua ditemukan untuk "{query}"</p>
              <p className="text-xs text-faint">Coba kata kunci lain atau pilih dari pencarian populer di atas.</p>
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
