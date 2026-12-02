import React from 'react';
import { DonghuaGenre } from '../types';
import { Layers } from 'lucide-react';

interface GenreBarProps {
  genres: DonghuaGenre[];
  selectedGenre: string | null;
  onSelectGenre: (genreSlug: string | null) => void;
}

export const GenreBar: React.FC<GenreBarProps> = ({
  genres,
  selectedGenre,
  onSelectGenre
}) => {
  const pill = (active: boolean) =>
    `px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
      active
        ? 'bg-ink text-canvas border border-ink'
        : 'border border-line text-mute hover:text-ink hover:border-line-strong'
    }`;

  return (
    <div className="w-full py-3">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <button onClick={() => onSelectGenre(null)} className={`flex items-center gap-1.5 ${pill(selectedGenre === null)}`}>
          <Layers className="w-3.5 h-3.5" />
          <span>Semua Genre</span>
        </button>

        {genres.map((g) => (
          <button
            key={g.slug || g.name}
            onClick={() => onSelectGenre(selectedGenre === g.slug ? null : g.slug)}
            className={pill(selectedGenre === g.slug)}
          >
            {g.name}
          </button>
        ))}
      </div>
    </div>
  );
};
