// Jalankan: node --test src/lib/routing.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewKindForSlug, seriesSlugFor, isDetailEmpty, isEpisodeEmpty } from './routing.ts';

test('slug episode dikenali sebagai view watch', () => {
  assert.equal(
    viewKindForSlug('battle-through-the-heavens-season-5-episode-219-subtitle-indonesia'),
    'watch'
  );
});

test('slug series dikenali sebagai view detail', () => {
  assert.equal(viewKindForSlug('battle-through-the-heavens-season-5'), 'detail');
});

test('slug episode jadi series slug untuk halaman detail', () => {
  assert.equal(
    seriesSlugFor('battle-through-the-heavens-season-5-episode-219-subtitle-indonesia'),
    'battle-through-the-heavens-season-5'
  );
});

test('detail tanpa episode dianggap kosong (soft-404 -> 404)', () => {
  assert.equal(isDetailEmpty({ title: 'x', episodes: [] }), true);
  assert.equal(isDetailEmpty({ title: 'x', episodes: [{ slug: 'a' }] }), false);
  assert.equal(isDetailEmpty(null), true);
});

test('episode tanpa mirror dianggap kosong (fallback palsu)', () => {
  assert.equal(isEpisodeEmpty({ title: 'x', mirrors: [] }), true);
  assert.equal(isEpisodeEmpty({ title: 'x', mirrors: [{ name: 'Dailymotion' }] }), false);
  assert.equal(isEpisodeEmpty(null), true);
});

test('hasil fallback statis selalu 404, walau daftarnya terisi', () => {
  // Fallback detail mengisi 12 episode palsu dan fallback episode 3 mirror
  // palsu, jadi panjang array saja tidak cukup.
  assert.equal(isDetailEmpty({ episodes: [{ slug: 'a' }], isFallback: true }), true);
  assert.equal(isEpisodeEmpty({ mirrors: [{ name: 'x' }], isFallback: true }), true);
});
