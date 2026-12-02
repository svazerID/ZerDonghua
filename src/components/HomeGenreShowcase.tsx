import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Rows, LayoutGrid } from 'lucide-react';
import { donghuaApi } from '../services/donghuaApi';
import { DonghuaCardItem } from '../types';
import { DonghuaCard } from './DonghuaCard';
import { SectionHeading } from './SectionHeading';

interface HomeGenreShowcaseProps {
  selectedGenre: string;
  genres: Array<{ name: string; slug: string; count?: string }>;
  onSelectGenre: (slug: string) => void;
  onSelect: (item: DonghuaCardItem) => void;
  onWatch: (item: DonghuaCardItem) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: (slug: string) => boolean;
}

export const HomeGenreShowcase: React.FC<HomeGenreShowcaseProps> = ({
  selectedGenre,
  genres,
  onSelectGenre,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const [items, setItems] = useState<DonghuaCardItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const [hasMore, setHasMore] = useState<boolean>(true);
  const sliderRef = useRef<HTMLDivElement>(null);

  const activeGenreObj = genres.find((g) => g.slug === selectedGenre) || {
    name: selectedGenre || 'Cultivation',
    slug: selectedGenre || 'cultivation'
  };

  useEffect(() => {
    if (!selectedGenre) return;
    setLoading(true);
    donghuaApi
      .getDonghuaByGenre(selectedGenre, page)
      .then((data) => {
        setItems(data.results || []);
        setHasMore(data.pagination?.hasNextPage ?? false);
      })
      .catch((err) => console.error('Failed to load genre donghua:', err))
      .finally(() => setLoading(false));
  }, [selectedGenre, page]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (!selectedGenre && items.length === 0) return null;

  return (
    <section id="genre-showcase" className="py-6 sm:py-8">
      <SectionHeading
        title={`Koleksi Genre: ${activeGenreObj.name}`}
        description={`Jelajahi serial donghua terbaik dalam kategori ${activeGenreObj.name}`}
        className="mb-4"
        actions={
          <>
            <div className="flex items-center gap-1 border border-line rounded-btn p-0.5">
              <button
                onClick={() => setViewMode('slider')}
                className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                  viewMode === 'slider' ? 'text-ink bg-elevated' : 'text-mute hover:text-ink'
                }`}
                title="Slide ke samping"
              >
                <Rows className="w-3.5 h-3.5 rotate-90" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'text-ink bg-elevated' : 'text-mute hover:text-ink'
                }`}
                title="Tampilan Grid"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            {viewMode === 'slider' && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleScroll('left')}
                  className="w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
                  title="Geser ke kiri"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleScroll('right')}
                  className="w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
                  title="Geser ke kanan"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        }
      />

      {/* Quick genre switcher: neutral pills until active. */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        {['action', 'cultivation', 'fantasy', 'isekai', 'sci-fi', 'romance', '2d'].map((gSlug) => {
          const matched = genres.find((g) => g.slug === gSlug) || { name: gSlug, slug: gSlug };
          const isActive = selectedGenre === gSlug;
          return (
            <button
              key={gSlug}
              onClick={() => {
                setPage(1);
                onSelectGenre(gSlug);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap capitalize ${
                isActive
                  ? 'bg-ink text-canvas'
                  : 'border border-line text-mute hover:text-ink hover:border-line-strong'
              }`}
            >
              {matched.name}
            </button>
          );
        })}
      </div>

      {/* Content Rendering */}
      {loading ? (
        <div className="py-16 text-center text-mute rounded-card bg-surface border border-line space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-accent-soft border-t-transparent animate-spin mx-auto" />
          <p className="text-xs">Memuat koleksi {activeGenreObj.name}...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-mute rounded-card bg-surface border border-line space-y-2">
          <p className="text-sm font-semibold">Tidak ada donghua ditemukan untuk genre ini.</p>
        </div>
      ) : viewMode === 'slider' ? (
        <div
          ref={sliderRef}
          className="flex items-stretch gap-3 sm:gap-4 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory no-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {items.map((item, index) => (
            <div
              key={item.slug || `${item.title}-${index}`}
              className="w-[160px] sm:w-[185px] md:w-[200px] shrink-0 snap-start"
            >
              <DonghuaCard
                item={item}
                onSelect={onSelect}
                onWatch={onWatch}
                onToggleBookmark={onToggleBookmark}
                isBookmarked={isBookmarked(item.slug)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
            {items.map((item, index) => (
              <DonghuaCard
                key={item.slug || `${item.title}-${index}`}
                item={item}
                onSelect={onSelect}
                onWatch={onWatch}
                onToggleBookmark={onToggleBookmark}
                isBookmarked={isBookmarked(item.slug)}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-btn border border-line text-mute hover:text-ink disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-colors cursor-pointer"
            >
              Halaman Sebelumnya
            </button>
            <span className="text-xs text-mute font-semibold px-2">
              Halaman {page}
            </span>
            <button
              disabled={!hasMore}
              onClick={() => setPage((p) => p + 1)}
              className="px-4 py-2 rounded-btn bg-accent text-white text-xs font-bold transition-opacity hover:opacity-90 disabled:opacity-30 disabled:pointer-events-none"
            >
              Halaman Selanjutnya
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
