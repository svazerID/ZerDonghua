import React from 'react';
import { SafeImage as Image } from './SafeImage';
import { Play, Trash2 } from 'lucide-react';
import { WatchHistoryEntry } from '../types';
import { SectionHeading } from './SectionHeading';

interface ContinueWatchingSectionProps {
  history: WatchHistoryEntry[];
  onResume: (item: WatchHistoryEntry) => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
}

export const ContinueWatchingSection: React.FC<ContinueWatchingSectionProps> = ({
  history,
  onResume,
  onRemove,
  onClear
}) => {
  if (!history || history.length === 0) return null;

  return (
    <section className="py-4">
      <SectionHeading
        title="Lanjutkan Menonton"
        description="Tersimpan dari pemutaran terakhir Anda"
        className="mb-4"
        actions={
          <button
            onClick={onClear}
            className="text-xs text-mute hover:text-bad flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {history.map((item) => (
          <div
            key={item.slug}
            className="group relative p-3 rounded-card bg-elevated border border-line hover:border-line-strong flex items-center justify-between gap-3 transition-colors cursor-pointer"
            onClick={() => onResume(item)}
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
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-4 h-4 fill-white text-white" />
                  </div>
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <h4 className="text-xs font-semibold text-ink group-hover:text-accent-soft truncate">
                  {item.seriesTitle || item.title}
                </h4>
                <p className="text-[11px] text-accent-soft font-medium truncate">
                  {item.episodeNumber ? `Ep ${item.episodeNumber}` : item.title}
                </p>
                {/* Progress bar — only when a real progress value exists;
                    a fake width made untouched episodes look half-watched. */}
                {item.progressPercent > 0 && (
                  <div className="w-24 h-1 bg-line rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full"
                      style={{ width: `${Math.min(item.progressPercent, 100)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove(item.slug);
              }}
              className="p-1.5 rounded-btn bg-line hover:bg-bad/15 text-mute hover:text-bad transition-colors border border-transparent hover:border-bad/30"
              title="Hapus"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
