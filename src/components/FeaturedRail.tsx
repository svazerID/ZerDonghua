import React, { useRef } from 'react';
import { SafeImage as Image } from './SafeImage';
import { Play, Bookmark, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { DonghuaRecommendation, DonghuaCardItem, MAX_VISIBLE_CARDS } from '../types';
import { SectionHeading } from './SectionHeading';

interface FeaturedRailProps {
  recommendations: DonghuaRecommendation[];
  onSelect: (slug: string) => void;
  onWatch: (slug: string, title?: string) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: (slug: string) => boolean;
}

export const FeaturedRail: React.FC<FeaturedRailProps> = ({
  recommendations,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!recommendations || recommendations.length === 0) return null;

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -360 : 360;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section id="recommendations" className="py-6 sm:py-8">
      <SectionHeading
        title="Rekomendasi Pilihan Editor"
        description="Serial donghua kultivasi & fantasi terbaik dengan rating tertinggi"
        className="mb-5"
        actions={
          <>
            <button
              onClick={() => scroll('left')}
              className="w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
              title="Geser ke kiri"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-8 h-8 rounded-btn border border-line text-sub hover:border-line-strong hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
              title="Geser ke kanan"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        }
      />

      {/* Horizontal Carousel (Slide ke samping) */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-4 overflow-x-auto pb-3 scroll-smooth no-scrollbar snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {recommendations.slice(0, MAX_VISIBLE_CARDS).map((item, idx) => {
          const bookmarked = isBookmarked(item.slug);
          const cardItem: DonghuaCardItem = {
            title: item.title,
            slug: item.slug,
            link: item.link,
            cover: item.cover
          };

          return (
            <div
              key={item.slug || idx}
              onClick={() => onSelect(item.slug)}
              className="w-[290px] sm:w-[340px] md:w-[380px] shrink-0 snap-start group relative rounded-card bg-elevated border border-line hover:border-line-strong p-4 transition-colors duration-300 flex gap-3.5 cursor-pointer overflow-hidden"
            >
              {/* Cover Image */}
              <div className="relative w-24 sm:w-28 aspect-[3/4] rounded-[8px] overflow-hidden shrink-0 bg-canvas border border-line">
                <Image
                  src={item.cover}
                  alt={item.title}
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 96px, 112px"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-accent text-white">
                  #{idx + 1}
                </span>
              </div>

              {/* Information Content */}
              <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-ink group-hover:text-accent-soft transition-colors line-clamp-2 leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-mute line-clamp-2 leading-relaxed">
                    {item.synopsis || 'Petualangan kultivasi epik penuh aksi dan sihir memukau.'}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onWatch(item.slug, item.title);
                    }}
                    className="flex-1 py-2 px-3 rounded-btn bg-accent hover:opacity-95 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Nonton</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(cardItem);
                    }}
                    className={`p-2 rounded-btn border transition-colors cursor-pointer ${
                      bookmarked
                        ? 'bg-accent text-white border-accent'
                        : 'border-line text-sub hover:border-line-strong hover:text-ink'
                    }`}
                    title={bookmarked ? 'Hapus Bookmark' : 'Simpan Bookmark'}
                  >
                    {bookmarked ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
