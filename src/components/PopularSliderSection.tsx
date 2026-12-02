import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, Rows } from 'lucide-react';
import { DonghuaCardItem, MAX_VISIBLE_CARDS } from '../types';
import { DonghuaCard } from './DonghuaCard';
import { SectionHeading } from './SectionHeading';

interface PopularSliderSectionProps {
  popularToday: DonghuaCardItem[];
  donghuaPopular?: {
    weekly: DonghuaCardItem[];
    monthly: DonghuaCardItem[];
    allTime: DonghuaCardItem[];
  };
  onSelect: (item: DonghuaCardItem) => void;
  onWatch: (item: DonghuaCardItem) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: (slug: string) => boolean;
}

export const PopularSliderSection: React.FC<PopularSliderSectionProps> = ({
  popularToday,
  donghuaPopular,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const [tab, setTab] = useState<'today' | 'weekly' | 'monthly' | 'allTime'>('today');
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const sliderRef = useRef<HTMLDivElement>(null);

  let activeList = popularToday;
  let sectionSubtitle = 'Donghua paling banyak ditonton hari ini';

  if (tab === 'weekly' && donghuaPopular?.weekly?.length) {
    activeList = donghuaPopular.weekly;
    sectionSubtitle = 'Top 10 donghua paling populer minggu ini';
  } else if (tab === 'monthly' && donghuaPopular?.monthly?.length) {
    activeList = donghuaPopular.monthly;
    sectionSubtitle = 'Peringkat donghua terfavorit bulan ini';
  } else if (tab === 'allTime' && donghuaPopular?.allTime?.length) {
    activeList = donghuaPopular.allTime;
    sectionSubtitle = 'Donghua legendaris dengan penonton terbanyak sepanjang masa';
  }

  const visibleList = activeList.slice(0, MAX_VISIBLE_CARDS);

  const handleScroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const tabs = [
    { id: 'today', label: 'Hari Ini', count: popularToday?.length || 0 },
    { id: 'weekly', label: 'Mingguan', count: donghuaPopular?.weekly?.length || 0 },
    { id: 'monthly', label: 'Bulanan', count: donghuaPopular?.monthly?.length || 0 },
    { id: 'allTime', label: 'All-Time', count: donghuaPopular?.allTime?.length || 0 }
  ] as const;

  const arrowClass =
    'w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer';

  return (
    <section id="popular" className="py-6 sm:py-8">
      <SectionHeading
        title="Peringkat & Populer"
        description={sectionSubtitle}
        className="mb-4"
        actions={
          <>
            <div className="flex items-center gap-1 border border-line rounded-btn p-0.5">
              <button
                onClick={() => setViewMode('slider')}
                className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                  viewMode === 'slider' ? 'text-ink bg-elevated' : 'text-mute hover:text-ink'
                }`}
                title="Slide ke samping (Carousel)"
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

      {/* Timeframe tabs: underline marks the active one instead of a filled pill. */}
      <div className="flex items-center gap-5 mb-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative shrink-0 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id ? 'text-ink' : 'text-mute hover:text-ink'
            }`}
          >
            {t.label} <span className="text-faint font-normal">({t.count})</span>
            {tab === t.id && <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent" />}
          </button>
        ))}
      </div>

      {/* Content Rendering: Slider / Carousel Mode vs Grid Mode */}
      {viewMode === 'slider' ? (
        <div
          ref={sliderRef}
          className="flex items-stretch gap-2.5 sm:gap-4 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {visibleList.map((item, index) => (
            <div
              key={item.slug || `${item.title}-${index}`}
              className="w-[140px] xs:w-[160px] sm:w-[190px] md:w-[210px] shrink-0 snap-start"
            >
              <DonghuaCard
                item={item}
                rank={tab !== 'today' ? item.rank || index + 1 : undefined}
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
              rank={tab !== 'today' ? item.rank || index + 1 : undefined}
              onSelect={onSelect}
              onWatch={onWatch}
              onToggleBookmark={onToggleBookmark}
              isBookmarked={isBookmarked(item.slug)}
            />
          ))}
        </div>
      )}
    </section>
  );
};
