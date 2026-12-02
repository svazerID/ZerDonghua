import React from 'react';
import { SafeImage as Image } from './SafeImage';
import { Play, Flame, Bookmark, Check } from 'lucide-react';
import { DonghuaCardItem } from '../types';
import { motion } from 'motion/react';

interface DonghuaCardProps {
  item: DonghuaCardItem;
  onSelect: (item: DonghuaCardItem) => void;
  onWatch: (item: DonghuaCardItem) => void;
  onToggleBookmark: (item: DonghuaCardItem) => void;
  isBookmarked: boolean;
  rank?: number;
}

// One badge, one caption: the poster does the work. The card itself never
// moves on hover; the image scales and the title grows an accent rule.
export const DonghuaCard: React.FC<DonghuaCardProps> = ({
  item,
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked,
  rank
}) => {
  const topBadge = rank !== undefined ? `#${rank}` : item.hot ? 'HOT' : null;
  const caption = item.episode || item.status;

  return (
    <motion.div
      whileTap={{ scale: 0.995 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="group relative flex cursor-pointer select-none flex-col rounded-card border border-line bg-surface p-2 transition-colors duration-200 hover:border-line-strong sm:p-2.5"
      onClick={() => onSelect(item)}
    >
      {/* Poster */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[8px] bg-canvas">
        <Image
          src={item.cover}
          alt={item.title}
          fill
          loading="lazy"
          decoding="async"
          sizes="(max-width: 640px) 45vw, 200px"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />

        {/* Bottom-only scrim so the caption stays legible. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

        {topBadge && (
          <span
            className={`absolute left-2 top-2 z-10 flex items-center gap-0.5 rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ${
              rank !== undefined ? 'bg-accent' : 'bg-warn'
            }`}
          >
            {rank === undefined && <Flame className="h-2.5 w-2.5 fill-white" />}
            {topBadge}
          </span>
        )}

        {/* Visual stays small; ::before extends the tap target to 44px. */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(item);
          }}
          aria-pressed={isBookmarked}
          className={`absolute right-1.5 top-1.5 z-20 flex h-8 w-8 items-center justify-center rounded-btn before:absolute before:-inset-1.5 before:content-[''] ${
            isBookmarked
              ? 'bg-accent text-white'
              : 'border border-white/20 bg-black/60 text-white hover:bg-black/80'
          }`}
          title={isBookmarked ? 'Hapus dari bookmark' : 'Simpan ke bookmark'}
        >
          {isBookmarked ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
        </button>

        {/* Plain caption, no pill: episode when known, status otherwise. */}
        {caption && (
          <span className="pointer-events-none absolute inset-x-2 bottom-2 z-10 truncate text-[11px] font-semibold text-white/90">
            {caption}
          </span>
        )}

        <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onWatch(item);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-btn bg-accent text-white transition-transform hover:scale-[1.02] active:scale-95"
            title="Nonton Sekarang"
          >
            <Play className="h-4 w-4 fill-white" />
          </button>
        </div>
      </div>

      {/* Title + factual metadata only, no chips. */}
      <div className="mt-2 flex flex-1 flex-col">
        <h3 className="text-xs font-semibold leading-tight text-ink transition-colors group-hover:text-accent-soft sm:text-sm">
          <span className="line-clamp-2">{item.title}</span>
          <span
            aria-hidden="true"
            className="mt-1 block h-0.5 w-full origin-left scale-x-0 rounded-full bg-accent-soft transition-transform duration-300 group-hover:scale-x-100"
          />
        </h3>
        {item.seriesTitle && item.seriesTitle !== item.title && (
          <p className="mt-1 line-clamp-1 text-[11px] text-mute">{item.seriesTitle}</p>
        )}
        {item.type && (
          <p className="mt-auto pt-1.5 text-[10px] uppercase tracking-[0.12em] text-faint">
            {item.type}
          </p>
        )}
      </div>
    </motion.div>
  );
};
