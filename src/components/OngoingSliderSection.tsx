import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Rows, LayoutGrid } from 'lucide-react';
import { DonghuaCardItem, MAX_VISIBLE_CARDS } from '../types';
import { DonghuaCard } from './DonghuaCard';
import { SectionHeading } from './SectionHeading';

interface OngoingSliderSectionProps {
  donghuaBaru: Array<DonghuaCardItem & { episode?: string }>;
  onSelect: (item: DonghuaCardItem) => void;
  onWatch: (item: DonghuaCardItem) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: (slug: string) => boolean;
}

export const OngoingSliderSection: React.FC<OngoingSliderSectionProps> = ({
  donghuaBaru,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const sliderRef = useRef<HTMLDivElement>(null);

  if (!donghuaBaru || donghuaBaru.length === 0) return null;

  const visible = donghuaBaru.slice(0, MAX_VISIBLE_CARDS);

  const handleScroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Pass the source fields through, not invented ones: only `episode` and `type`
  // exist upstream, and a fabricated "Ongoing" reads as real metadata.
  const toCard = (item: DonghuaCardItem & { episode?: string }): DonghuaCardItem => ({
    title: item.title,
    slug: item.slug,
    link: item.link,
    cover: item.cover,
    episode: item.episode,
    type: item.type
  });

  const arrowClass =
    'w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer';

  return (
    <section id="ongoing" className="py-6 sm:py-8">
      <SectionHeading
        title="Sedang Tayang"
        description="Serial donghua yang sedang berlangsung dan paling aktif diperbarui saat ini"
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

      {/* Content Rendering: Slider or Grid */}
      {viewMode === 'slider' ? (
        <div
          ref={sliderRef}
          className="flex items-stretch gap-2.5 sm:gap-4 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {visible.map((item, index) => (
            <div
              key={item.slug || `${item.title}-${index}`}
              className="w-[140px] xs:w-[160px] sm:w-[185px] md:w-[200px] shrink-0 snap-start"
            >
              <DonghuaCard
                item={toCard(item)}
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
          {visible.map((item, index) => (
            <DonghuaCard
              key={item.slug || `${item.title}-${index}`}
              item={toCard(item)}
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
