// Jalankan: node --test src/lib/routing.test.ts
//
// Aturan view berdasarkan slug, dipakai server (halaman detail/episode,
// 404) dan klien (App.tsx) supaya keduanya menentukan view yang sama.

export type ViewKind = 'detail' | 'watch';

const EPISODE_SLUG = /-episode-\d+/i;

export function viewKindForSlug(slug: string): ViewKind {
  return EPISODE_SLUG.test(slug) ? 'watch' : 'detail';
}

// Slug episode tidak punya data detail sendiri; arahkan ke series-nya.
export function seriesSlugFor(slug: string): string {
  return slug.replace(/-episode-\d+.*$/i, '');
}

// Data fallback statis tidak punya episode/mirror sungguhan: jangan dirender
// sebagai halaman, itu yang bikin slug ngawur tampak seperti halaman nyata.
// Fallback static mengisi daftar episode/mirror palsu, jadi penanda
// `isFallback` dari donghuaServer.ts yang menentukan, bukan panjang array.
export function isDetailEmpty(detail: any): boolean {
  return (
    !detail ||
    detail.isFallback === true ||
    !Array.isArray(detail.episodes) ||
    detail.episodes.length === 0
  );
}

export function isEpisodeEmpty(episode: any): boolean {
  return (
    !episode ||
    episode.isFallback === true ||
    !Array.isArray(episode.mirrors) ||
    episode.mirrors.length === 0
  );
}
