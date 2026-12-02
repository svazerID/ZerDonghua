import React, { useRef, useState } from 'react';
import { Search, Flame, Rows, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { DonghuaCardItem, MAX_VISIBLE_CARDS } from '../types';
import { DonghuaCard } from './DonghuaCard';
import { SectionHeading } from './SectionHeading';

interface LatestUpdatedSectionProps {
  latestRelease: DonghuaCardItem[];
  onSelect: (item: DonghuaCardItem) => void;
  onWatch: (item: DonghuaCardItem) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: (slug: string) => boolean;
}

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'hot', label: 'Hot' },
  { id: 'sub', label: 'Sub Indo' }
] as const;

export const LatestUpdatedSection: React.FC<LatestUpdatedSectionProps> = ({
  latestRelease,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const [filter, setFilter] = useState<'all' | 'hot' | 'sub'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const sliderRef = useRef<HTMLDivElement>(null);

  // Filter items
  const filteredList = latestRelease.filter((item) => {
    // Search match
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(term);
      const matchSeries = item.seriesTitle?.toLowerCase().includes(term);
      if (!matchTitle && !matchSeries) return false;
    }

    if (filter === 'hot') return item.hot === true;
    if (filter === 'sub') return item.subStatus?.toLowerCase().includes('sub');
    return true;
  });

  const visibleList = filteredList.slice(0, MAX_VISIBLE_CARDS);

  const handleScroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const arrowClass =
    'w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer';

  return (
    <section id="latest" className="py-6 sm:py-8">
      <SectionHeading
        title="Episode Terbaru"
        description="Episode donghua subtitle Indonesia terbaru yang baru saja tayang"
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
                <button onClick={() => handleScroll('left')} className={arrowClass} title="Geser ke kiri">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => handleScroll('right')} className={arrowClass} title="Geser ke kanan">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        }
      />

      {/* Filter row: pills read as text until active, no accent fill. */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              filter === f.id
                ? 'bg-ink text-canvas'
                : 'border border-line text-mute hover:text-ink hover:border-line-strong'
            }`}
          >
            {f.label}
            {f.id === 'all' && ` (${latestRelease.length})`}
          </button>
        ))}

        <div className="relative ml-auto">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari rilis terbaru..."
            className="w-36 sm:w-44 pl-8 pr-3 py-1.5 rounded-btn border border-line focus:border-line-strong bg-transparent text-xs text-ink placeholder-faint focus:outline-none transition-colors"
          />
          <Search className="w-3.5 h-3.5 text-faint absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Main Section: Full-width Slider or Grid */}
      <div>
        {filteredList.length > 0 ? (
          viewMode === 'slider' ? (
            <div
              ref={sliderRef}
              className="flex items-stretch gap-2.5 sm:gap-4 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {visibleList.map((item, index) => (
                <div
                  key={item.slug || `${item.title}-${index}`}
                  className="w-[140px] xs:w-[160px] sm:w-[185px] md:w-[200px] shrink-0 snap-start"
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
            <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
              {visibleList.map((item, index) => (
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
          )
        ) : (
          <div className="py-20 text-center text-mute rounded-card border border-line space-y-2">
            <p className="text-sm font-semibold">Tidak ada episode yang sesuai filter.</p>
            <button
              onClick={() => {
                setFilter('all');
                setSearchTerm('');
              }}
              className="px-4 py-1.5 rounded-btn bg-accent text-white text-xs font-bold cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
