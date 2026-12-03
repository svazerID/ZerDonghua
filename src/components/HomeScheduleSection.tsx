import React, { useState, useEffect, useRef } from 'react';
import { SafeImage as Image } from './SafeImage';
import { Clock, Play, Info, ChevronLeft, ChevronRight, Rows, LayoutGrid } from 'lucide-react';
import { donghuaApi } from '../services/donghuaApi';
import { DonghuaScheduleItem, DonghuaCardItem } from '../types';
import { SectionHeading } from './SectionHeading';

interface HomeScheduleSectionProps {
  onSelect: (slug: string) => void;
  onWatch: (slug: string, title?: string) => void;
  onToggleBookmark?: (item: DonghuaCardItem) => void;
  isBookmarked?: (slug: string) => boolean;
}

const INDO_DAYS: Record<string, string> = {
  Monday: 'Senin',
  Tuesday: 'Selasa',
  Wednesday: 'Rabu',
  Thursday: 'Kamis',
  Friday: 'Jumat',
  Saturday: 'Sabtu',
  Sunday: 'Minggu'
};

export const HomeScheduleSection: React.FC<HomeScheduleSectionProps> = ({
  onSelect,
  onWatch,
  onToggleBookmark,
  isBookmarked
}) => {
  const [scheduleData, setScheduleData] = useState<Record<string, DonghuaScheduleItem[]>>({});
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    donghuaApi
      .getSchedule()
      .then((data) => {
        setScheduleData(data);
        const days = Object.keys(data);
        if (days.length > 0) {
          // Detect current day
          const dayIndex = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
          const dayMapping = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const todayEn = dayMapping[dayIndex];
          const matchedDay = days.find((d) => d.toLowerCase() === todayEn.toLowerCase()) || days[0];
          setSelectedDay(matchedDay);
        }
      })
      .catch((err) => console.error('Failed to load home schedule:', err))
      .finally(() => setLoading(false));
  }, []);

  const days = Object.keys(scheduleData);
  const currentItems = selectedDay ? scheduleData[selectedDay] || [] : [];

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -360 : 360;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Determine today name
  const dayIndex = new Date().getDay();
  const todayEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIndex];

  return (
    <section id="schedule-section" className="js-only py-6 sm:py-8">
      <SectionHeading
        title="Jadwal Rilis Mingguan"
        description="Waktu tayang dan jadwal siaran donghua terbaru setiap hari"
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

      {/* Day Selector Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
        {days.map((day) => {
          const isToday = day.toLowerCase() === todayEn.toLowerCase();
          const isSelected = selectedDay === day;
          const indoName = INDO_DAYS[day] || day;
          const count = scheduleData[day]?.length || 0;

          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                isSelected
                  ? 'bg-ink text-canvas border border-ink'
                  : 'border border-line text-mute hover:text-ink hover:border-line-strong'
              }`}
            >
              <span>{indoName}</span>
              <span className="text-[10px] opacity-75">({count})</span>
              {isToday && (
                <span className="ml-1 px-1.5 py-0.2 rounded text-[9px] font-black bg-warn text-white uppercase tracking-wider">
                  Hari Ini
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Schedule Items List */}
      {loading ? (
        <div className="py-16 text-center text-mute rounded-card bg-surface border border-line space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-accent-soft border-t-transparent animate-spin mx-auto" />
          <p className="text-xs">Memuat jadwal siaran donghua...</p>
        </div>
      ) : currentItems.length === 0 ? (
        <div className="py-12 text-center text-mute rounded-card bg-surface border border-line">
          <p className="text-xs font-semibold">Tidak ada jadwal siaran untuk hari ini.</p>
        </div>
      ) : viewMode === 'slider' ? (
        <div
          ref={scrollRef}
          className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory no-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {currentItems.map((item, idx) => (
            <div
              key={item.slug || idx}
              onClick={() => onSelect(item.slug)}
              className="w-[240px] sm:w-[270px] shrink-0 snap-start group relative rounded-card bg-elevated border border-line hover:border-line-strong p-3.5 transition-colors duration-300 flex flex-col justify-between cursor-pointer"
            >
              <div className="flex gap-3">
                {/* Poster image */}
                <div className="relative w-20 sm:w-22 aspect-[3/4] rounded-btn overflow-hidden shrink-0 bg-canvas border border-line">
                  <Image
                    src={item.cover}
                    alt={item.title}
                    fill
                    loading="lazy"
                    decoding="async"
                    sizes="80px"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.episode && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-accent text-white">
                      Ep {item.episode}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-ok mb-1">
                      <Clock className="w-3 h-3" />
                      <span>{item.releaseTime || 'Jadwal Tayang'}</span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-semibold text-ink group-hover:text-accent-soft transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </div>

                  <span className="text-[10px] text-mute mt-2 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
                    <span>Rilis {INDO_DAYS[selectedDay] || selectedDay}</span>
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-line">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onWatch(item.slug, item.title);
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-btn bg-accent text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Tonton</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(item.slug);
                  }}
                  className="p-1.5 rounded-btn text-sub hover:text-ink border border-line hover:border-line-strong transition-colors cursor-pointer"
                  title="Lihat Detail"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {currentItems.map((item, idx) => (
            <div
              key={item.slug || idx}
              onClick={() => onSelect(item.slug)}
              className="group relative rounded-card bg-elevated border border-line hover:border-line-strong p-3.5 transition-colors duration-300 flex flex-col justify-between cursor-pointer"
            >
              <div className="flex gap-3">
                <div className="relative w-20 aspect-[3/4] rounded-btn overflow-hidden shrink-0 bg-canvas border border-line">
                  <Image
                    src={item.cover}
                    alt={item.title}
                    fill
                    loading="lazy"
                    decoding="async"
                    sizes="80px"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.episode && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-accent text-white">
                      Ep {item.episode}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-ok mb-1">
                      <Clock className="w-3 h-3" />
                      <span>{item.releaseTime || 'Jadwal Tayang'}</span>
                    </div>
                    <h3 className="text-xs font-semibold text-ink group-hover:text-accent-soft transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </div>

                  <span className="text-[10px] text-mute mt-2">
                    Rilis setiap {INDO_DAYS[selectedDay] || selectedDay}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-line">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onWatch(item.slug, item.title);
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-btn bg-accent text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Tonton</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(item.slug);
                  }}
                  className="p-1.5 rounded-btn text-sub hover:text-ink border border-line hover:border-line-strong transition-colors cursor-pointer"
                  title="Lihat Detail"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
