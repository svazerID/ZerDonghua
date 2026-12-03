# FIX_LOG — Ruang hitam kosong di beranda

**Tanggal:** 2026-12-03
**Komponen:** `src/components/Reveal.tsx`, `src/app/globals.css`, `src/App.tsx`,
`src/components/GenreRailSection.tsx`, `src/components/HomeScheduleSection.tsx`,
`src/components/PortalStatsBanner.tsx`, `src/components/Header.tsx`,
`src/components/ZerDonghuaLogo.tsx`
**Severity:** High (homepage tampak kosong / tidak bisa dibaca)

---

## Symptom
Laporan: "masih ada ruang hitam kosong" di beranda. Screenshot user menunjukkan
halaman berhenti tepat setelah banner statistik, status jaringan `0,0 KB/s`.

## Root Cause (3, semuanya nyata)
1. `Reveal` merender `opacity:0; translateY(12px)` dari server dan baru
   menghapusnya lewat `IntersectionObserver`. Kalau JS lambat/mati, atau user
   melompat scroll melewati elemen, wrapper tetap transparan dan menyisakan
   tinggi kosong. Terukur 12 elemen `opacity:0` di dalam viewport.
2. Semua section beranda + footer di-`lazy()`, jadi HTML tanpa JS berhenti
   setelah `spotlight` (1 `<section>` di DOM) dan `fallback={<div h-48/>}`
   menyisakan blok kosong 192px per section.
3. `main` punya `pb-24` (96px) *dan* footer `mt-16` (64px) di mobile, padahal
   footer sudah punya `pb-24` untuk bottom nav → celah 160px di akhir halaman.

## Fix
- `Reveal` kini hanya membungkus anak dengan kelas `reveal-in`; animasinya
  `@keyframes` di CSS. Konten selalu `opacity:1` setelah stylesheet dimuat,
  tidak bisa "nyangkut" karena JS, dan tetap hormati
  `prefers-reduced-motion`.
- Section beranda + `Footer` diimpor eager (total ~16 kB gzip). Semua
  `Suspense fallback={<div h-48/>}` dihapus. Modal (`WeeklySchedule`,
  `WatchlistDrawer`, `SearchModal`, `WatchModal`, `DetailsModal`) tetap
  code-split / eager sesuai kebutuhan SSR.
- `main` tidak lagi memakai `pb-24 md:pb-0`; jarak ke bottom nav cukup dari
  footer.
- Rail genre dan jadwal mengambil data di klien, jadi hanya skeleton kosong
  tanpa JS: diberi kelas `js-only` dan disembunyikan lewat
  `@media (scripting: none)`.
- `PortalStatsBanner`: `min-w-0` + `text-sm` di mobile supaya label
  "Multi-Server HD"/"Jadwal Mingguan" tidak terpotong.
- Tagline logo disembunyikan di bawah `sm` (bertabrakan dengan tombol search
  di layar 350px) dan `whitespace-nowrap`. Wordmark `size="md"` turun ke
  `text-base` di mobile, dan ikon Jadwal di header disembunyikan di bawah
  380px karena bottom dock sudah menyediakan Jadwal.

## Verification
- `npm run build` sukses, `node --test src/lib/routing.test.ts` (6 pass) dan
  `src/lib/mirrors.test.ts` (8 pass).
- HTML `next start`: 11 `<section>`, footer ada, `opacity:0` = 0, `h-48` = 0.
- Headless Chrome 390px: tanpa JS, IntersectionObserver dihapus, fast-scroll,
  dan network 400 kbps → tidak ada node transparan (`nodes: []`), footer
  `opacity` 1, gap antar section 32px, tidak ada celah ekor 160px.

## Catatan
- `npm run lint` tidak bisa dipakai sebagai gate: `next lint` membuka prompt
  setup ESLint di repo ini.

---

# FIX_LOG — Deep link SSR, 404 sungguhan, pencarian deterministik, riwayat menonton

**Tanggal:** 2026-12-02
**Komponen:** `src/app/[slug]/page.tsx` (baru, menggantikan `[...slug]`),
`src/app/not-found.tsx` (baru), `src/app/page.tsx`, `src/App.tsx`,
`src/lib/routing.ts` + `routing.test.ts` (baru), `src/lib/donghuaServer.ts`,
`server/donghuaFallback.ts`, `DetailsModal`, `WatchModal`, `SearchModal`,
`ContinueWatchingSection`, `WatchlistDrawer`
**Severity:** High (deep link & soft-404)

---

## Symptom
- Membuka `/battle-through-the-heavens-season-5` (reload, share, atau tab
  baru) menampilkan beranda dengan modal, bukan halaman seri. Tanpa JS isinya
  kosong.
- Slug ngawur (`/tidak-ada-12345/`) menampilkan beranda (soft-404) dengan
  judul tab palsu dan data fallback statis.
- Pencarian tidak deterministik: query sama bisa memberi 8 hasil lalu 0.
- "Lanjutkan Menonton" sudah berisi sebelum menonton, bisa duplikat untuk
  episode yang sama, dengan progress bar 40% palsu.

## Root Cause
1. `src/app/[...slug]/page.tsx` adalah catch-all yang selalu merender
   beranda; view detail/episode hanya dibuka klien setelah hidrasi.
2. `getAnichinDetail` gagal untuk slug tak dikenal → `getFallbackDetail`
   mengisi data palsu (12 episode), sehingga server tidak bisa membedakan
   "tidak ada" dari "ada".
3. `getDonghua('search')` melempar ke fallback statis setiap kali 0 hasil,
   padahal 0 hasil adalah jawaban sah; hasil jadi bergantung cache per-isolate.
4. `WatchModal` memanggil `onSaveHistory` begitu fetch episode selesai, dan
   `App.tsx` meng-hardcode `progressPercent: 40` serta dedup hanya per `slug`.

## Fix
- Route `/[slug]`: `getDonghua('detail' | 'episode')` di server, `notFound()`
  bila data kosong/fallback; `DetailsModal`/`WatchModal`/`SearchModal` diimpor
  eager dan menerima `initialData` sehingga HTML pertama sudah berisi.
  `/?s=` merender hasil pencarian di server.
- `getFallbackDetail`/`getFallbackEpisode` menandai `isFallback: true`;
  `routing.ts` menganggapnya kosong (404), slug tak dikenal tidak lagi tampak
  seperti halaman nyata.
- `search`: 0 hasil dikembalikan apa adanya; fallback hanya saat error.
- Riwayat disimpan `WatchModal` hanya setelah mirror playable tampil, dedup
  `seriesSlug + episodeNumber`, `progressPercent: 0`; progress bar hanya
  dirender jika progress nyata ada.

## Catatan
- Route catch-all diganti route satu segmen: URL bersarang (`/a/b`) kini 404.
- Saat verifikasi (2026-12-02) `anichin.my` membalas Cloudflare 403 dari host
  ini, jadi jalur data-sukses diuji dengan memaksa fallback; jalur 404 dan
  `/?s=` diverifikasi lewat `next start` + `curl`.

# FIX_LOG — Rombak frontend editorial (anti AI-slop)

**Tanggal:** 2026-12-02
**Komponen:** `src/app/globals.css`, `src/components/SectionHeading.tsx` (baru),
`src/App.tsx`, 20 komponen UI lain
**Severity:** Medium (visual, bukan fungsional)

---

## Symptom
Bahasa visual beranda terasa generik: setiap elemen punya radius besar,
shadow, dan border sekaligus, sehingga poster tidak jadi fokus. Section
dibuka label kapital kecil di atas judul (pola khas template AI), kartu
membawa badge status `Ongoing` + chip genre yang menduplikasi info, hero
punya blob/gradient dekoratif di kanan, dan semua hover memakai scale kasar.
Tidak ada hierarki: kartu, panel, modal, dan tombol terlihat setara.

## Root Cause
Tidak ada skala radius/elevasi yang disepakati, jadi tiap komponen memilih
`rounded-2xl`/`rounded-xl`/`rounded-lg` sendiri dan menumpuk border + shadow.
Section heading ditulis ulang di 8 tempat dengan variasi yang berbeda-beda,
sehingga eyebrow dan ukuran judul ikut menyimpang. Animasi masuk juga
seragam tanpa jeda, membuat satu layar terasa "melompat" sekaligus.

## Fix
- **Token** (`globals.css`): `--r-card: 12px` dan `--r-btn: 8px` lewat
  `@theme inline` → `rounded-card`/`rounded-btn`. `rounded-full` hanya untuk
  indikator/pil. Tambah `focus-visible` ring dan warna selection/caret.
- **Heading**: `SectionHeading` baru `{ title, description?, actions?, className? }`
  dengan garis aksen `scaleX` 0→1. Dipakai 8 section bertitel; eyebrow dihapus.
- **Kartu** (`DonghuaCard`, `DonghuaCardSmall`): satu badge, caption polos,
  chip genre & status palsu dihapus, hover `scale-[1.02]`.
- **Hero** (`SpotlightHero`): blob & gradient kanan dihapus, backdrop
  scale 1→1.04 selama 7s, dimatikan lewat `useReducedMotion`.
- **Navigasi** (`Header`, `MobileBottomNav`): indikator pakai `layoutId`,
  radius mengikuti token.
- **Overlay** (`DetailsModal`, `SearchModal`, `WatchlistDrawer`,
  `WeeklySchedule`, `WatchModal`): radius/border/tombol disamakan; iframe
  player tidak disentuh.
- **Ritme** (`App.tsx`): stagger `Reveal` 0/0.04/0.08/0.12/0.16, spacing
  section `space-y-8 sm:space-y-12`.
- Easing tunggal `[0.22, 1, 0.36, 1]`, durasi 0.3–0.6s, tanpa bounce/parallax.

## Verification
- `npm run build` → sukses, 6 route terbentuk (`/`, `/[...slug]`,
  `/api/donghua`, `/api/img`, `/manifest.webmanifest`, `/_not-found`).
- `node --test src/lib/mirrors.test.ts` → 8/8 lulus (urutan mirror tidak berubah).
- `npm run dev` + `curl /` → 200, ±852 KB; judul "Rekomendasi Pilihan Editor",
  "Episode Terbaru", "Jadwal Rilis Mingguan", "Sedang Tayang", "Semua Genre"
  masing-masing muncul sekali di HTML.
- Grep kelas radius lama (`rounded-3xl/2xl/xl/lg/md`) di HTML SSR → 0 hasil.
- `npm run lint` **tidak** dipakai sebagai gate: `next lint` membuka prompt
  setup ESLint karena repo belum punya konfigurasi.
- Pemeriksaan visual 360/1440px, light/dark, dan reduced motion **belum**
  dilakukan di browser (Chromium sandbox gagal di host ini); yang terverifikasi
  baru HTML SSR + build.

## Skipped (YAGNI)
- Opsi desain B (kartu poster penuh warna) dan C (galeri grid rapat) — user
  memilih A, editorial persis-platform.
- Blur dekoratif / glassmorphism: dihapus total, bukan disisakan sebagai opsi.
- Migrasi ke design system baru atau library UI/ikon/font: tidak ada dependency
  baru, token yang sudah ada dipakai ulang.

## Known Ceiling
Kualitas visual masih dibatasi kualitas poster dari sumber scrape; tidak ada
filter/overlay yang menutupinya. Karena verifikasi browser tidak jalan di host
ini, regresi layout sempit/lebar baru akan terlihat saat dicek manual di
perangkat nyata.

---

# FIX_LOG — Poster / Cover Tidak Muncul di ZerDonghua

**Tanggal:** 2026-09-07
**Komponen:** `src/components/SafeImage.tsx`, `src/app/api/img/route.ts`, 10 komponen card/section
**Severity:** High (seluruh poster donghua tampil placeholder, bukan cover asli)

---

## Symptom
Poster donghua di halaman utama & semua section muncul sebagai placeholder
(unsplash), bukan cover asli dari `donghub.vip`. Terjadi baik di dev maupun
production (`zerdonghuaa.vercel.app`).

## Root Cause
`donghub.vip` memserving gambar di balik Cloudflare bot-protection yang
**403** pada request yang tidak membawa header `Referer` same-site.

Bukti:
```
curl -A "Mozilla/5.0" https://donghub.vip/.../poster.jpg        → 403
curl -A "Mozilla/5.0" -H "Referer: https://donghub.vip/" ...   → 200
```

Dua lapisan kegagalan sebelumnya:
1. `next/image` (default) → optimizer server-side fetch dari `donghub.vip`
   tanpa Referer → 403 → gambar optimizer gagal.
2. Setelah diganti `<img>` polos, browser fetch langsung dengan
   `Referer: https://zerdonghuaa.vercel.app/` → tetap 403 → `onError`
   fallback ke placeholder.

Penyebab inti = **Cloudflare memblokir request tanpa Referer same-site**,
bukan masalah optimizer semata.

## Fix
Tambah route proxy `/api/img?u=<encoded-url>` yang fetch gambar server-side
sambil menyuntikkan header `Referer: https://<host>/`. `SafeImage` mengarahkan
URL `donghub.vip` melalui proxy ini; placeholder unsplash hanya sisa fallback
terakhir di `onError`.

**File baru:** `src/app/api/img/route.ts`
- Validasi host (allowlist `donghub.vip`, `img/cdn.donghub.vip`, `i0.wp.com`,
  `images.weserv.nl`) agar tidak jadi open proxy.
- `Cache-Control: public, max-age=86400, immutable` → Vercel/Edge cache 1 hari.
- Return `content-type` asli + `Access-Control-Allow-Origin: *`.

**File diubah:** `src/components/SafeImage.tsx`
- `resolveSrc()` membungkus host ter-proxy jadi `/api/img?u=...`.
- `onError` tetap fallback ke unsplash bila proxy gagal.

**10 komponen** (tetap `import { SafeImage as Image }`):
`DonghuaCard, SpotlightHero, FeaturedRail, ContinueWatchingSection,
WeeklySchedule, SearchModal, WatchlistDrawer, HomeScheduleSection,
DetailsModal, ZerDonghuaLogo`.

## Verification
- `npx tsc --noEmit` → clean
- `npx next build` → route `/api/img` muncul, build sukses
- Proxy lokal: `GET /api/img?u=...donghub.vip...` → **200, image/jpeg, 180KB**
  (direct fetch → 403)
- SSR HTML: 37 cover via `/api/img?u=...`, **0** URL `donghub.vip` langsung
- Deploy: `git push origin main` → Vercel auto-build

## Skipped (YAGNI)
- Puppeteer / Playwright / cookie / headless browser untuk bypass Cloudflare
  → overkill; proxy + header Referer sudah cukup. Tambah hanya bila Cloudflare
  naik ke JS-challenge (5xx + captcha), bukan sekadar Referer-check.
- `next/image` optimizer → tidak dipakai karena tidak bisa inject Referer per-request.

## Known Ceiling
`ponytail:` proxy global tanpa rate-limit per-host. Bila traffic tinggi &
Cloudflare throttle, tambah in-memory LRU cache di `route.ts` atau naikkan
`max-age`.

---

# FIX_LOG — Watch Modal streaming section expansion

**Tanggal:** 2026-09-07
**Komponen:** `src/components/WatchModal.tsx`, `src/components/DonghuaCardSmall.tsx`

## Root Cause
Watch modal hanya dapat server-selector + prev/next. Tidak ada rekomendasi, related,
latest, popular, genre, atau footer — terlalu polos; tidak ada info poster-related.

## Fix
- `WatchModal`: lazy-fetch `donghuaApi.getHome()` (memoized) untuk latestRelease,
  donghuaPopular (weekly/monthly/allTime), genres.
- 5 section baru di bottom rail:
  1. **Rekomendasi** (`streamData.recommended`, dari episode API) — poster, horizontal scroll
  2. **Episode Terkait** (`streamData.relatedEpisodes`) — poster kecil, scrollable
  3. **Episode Terbaru** (`homeData.latestRelease`) — list teks tanpa poster (per request)
  4. **Populer** (`donghuaPopular.weekly/monthly/allTime`) — `DonghuaCardSmall` poster kecil
  5. **Genre tags** (`homeData.genres`) — static, informational
- **Footer**: credit + data source.
- `DonghuaCardSmall`: komponen baru, poster 100x140px, pakai `SafeImage`→`/api/img` proxy.

## Verified
- `tsc --noEmit` clean
- API episode (?action=episode) return: recommended 5, relatedEpisodes 1, streams 3 (Dailymotion/Dtube/Okru)
- API home: latestRelease 20, donghuaPopular 10/10/10, genres 26
- Dev server HTTP 200, home page SSR render OK

---

# FIX_LOG — Watch Modal section layout fixes

**Komponen:** `src/components/WatchModal.tsx`, `src/components/DonghuaCardSmall.tsx`

## Root Cause
- Player container pakai `aspect-video` → tinggi terbatas, video pendek.
- Footer di modal simpel (text centre) — diminta sama seperti Home.
- `relatedEpisodes` dari API ada di root `data.relatedEpisodes`, tapi kode baca `streamData?.relatedEpisodes` (undefined) → episode terkait ga muncul.
- `currentMirror` hardcode `playableMirrors[0]` → klik server ganti state tapi iframe ga ikut update.
- Popular sections scroll horizontal → diminta grid vertikal.

## Fixes
- `aspect-video` → `min-h-[50vh] sm:min-h-[60vh]`.
- Footer diganti full layout (grid 4 kolom, navigasi, info, copyright).
- `relatedEpisodes` dipisah ke state sendiri, set saat fetch episode; section pakai state tersebut.
- `currentMirror = allMirrors[selectedMirrorIndex] || playableMirrors[0] || allMirrors[0]`.
- Popular: 3 tab (Weekly/Monthly/All-Time) + list vertikal full-width card.
- Related episodes: layout list vertikal, pakai `ep.title`, `ep.episode`, `ep.postedBy`, `ep.released`.

## Verified
- `npm run build` sukses (type error `Film` → `Play` di footer diperbaiki).
- Server switch: click "Dtube" / "OKRU" → iframe berubah.
- Related episodes muncul setelah fetch.

---

# FIX_LOG — Scraper pindah ke anichin.my

**Tanggal:** 2026-10-31
**Commit:** `b33fe31`
**Komponen:** `server/anichinScraper.ts`, `src/lib/donghuaServer.ts`, `src/app/api/img/route.ts`

## Symptom
Seluruh katalog kosong / gagal fetch dari container: `anichin.cafe` dan semua
domain `anichin.*` lain tidak bisa dijangkau lewat egress proxy (000), padahal
sebelumnya jadi sumber scrape utama.

## Root Cause
Bukan bug kode — domain sumbernya sendiri tidak menjawab dari container.
`https://anichin.my` menjawab 200 lewat proxy yang sama, jadi sumbernya
masih hidup, cuma pindah domain.

## Fix
- `BASE_URL` scraper pindah ke `anichin.my`; allowlist image proxy ikut
  disesuaikan.
- Heading home diterjemahkan ke Indonesia ("Rilisan Terbaru" /
  "Rekomendasi").
- Genre dikumpulkan dari link `/genres/` yang distinct (9 genre; tidak ada
  `ul.genre` di `.my`).
- Title dedupe dijangkarkan ke awal string saja — regex lama memakan angka
  dan huruf di tengah judul ("177" → "17", "Good" → "God").
- Pagination genre diperbaiki (`\\d` → `\d` di regex; genre action sekarang
  43 halaman).

## Verification
- API live: home 18 rekomendasi / 20 latest / 20 popular, detail Renegade
  Immortal 164 episode, episode 164 dengan 5 mirror asli (OK.ru pertama,
  bukan fallback rickroll), search 7 hasil, genre action 10/halaman,
  schedule 7 hari.
- Switch ke `donghub.vip` sempat dicoba lalu dibatalkan (detail/episode-nya
  jatuh ke data statis); `donghubScraper` tetap ada di repo, tidak dipakai.

---

# FIX_LOG — Search, slug series, dan Play dari kartu series

**Tanggal:** 2026-10-31
**Commit:** `91e5069`
**Komponen:** `src/lib/donghuaServer.ts`, `server/anichinScraper.ts`, `src/services/donghuaApi.ts`

## Symptom
Hasil search / genre tidak bisa dibuka: detail jatuh ke fallback statis
palsu (12 episode, cover svg) padahal judulnya ada di katalog.

## Root Cause
Link series di `anichin.my` berbentuk `/series/<slug>/`, tapi ekstraksi
slug hanya memotong prefix `/seri/`. Slug yang terbawa jadi
`series/<slug>`, lalu detail membangun `/seri/series/<slug>/` → 404 →
fallback statis.

## Fix
- Strip prefix `series/` dan `seri/` di tiga tempat: normalisasi card,
  schedule, dan `toSlug` (donghuaServer), detail scraper, dan detail/episode
  client (donghuaApi).
- Tombol Play di kartu series sekarang memutar episode terbaru series itu,
  bukan mirror fallback.
- Query "BTTH" (ada di placeholder search tapi 0 hasil upstream) diperluas
  jadi "Battle Through the Heavens".

## Verification
- Search "soul land" → detail asli (movie, 1 episode).
- Hasil pertama genre → detail 390 episode.
- Search "BTTH" → 7 hasil.
- Episode dengan slug series → Renegade Immortal ep 164 dengan mirror asli.
- Production: search BTTH → 7 hasil dengan bare slug, detail Battle
  Through the Heavens Season 5 → 217 episode.

---

# FIX_LOG — Routing URL detail, stream, dan search

**Tanggal:** 2026-10-31
**Commit:** `fc41e83`
**Komponen:** `src/App.tsx`, `src/app/[...slug]/page.tsx`

## Symptom
Semua view (detail, stream, search) adalah modal di atas `/` tanpa history
entry sendiri. Tombol back HP langsung keluar aplikasi, bukan kembali ke
view sebelumnya.

## Root Cause
Navigasi view tidak pernah menyentuh history browser: tidak ada pushState,
tidak ada URL per view, dan `onClose()` modal dipanggil sebelum navigasi
sehingga App tidak menguasai penutupan.

## Fix
- View dibuka dengan `pushState`; state history membawa `appNav` + `view`.
- Tutup view lewat `history.back()` bila entry-nya dibuat aplikasi, atau
  `replaceState('/')` bila bukan.
- `popstate` merestore view dari URL + `history.state.view` (state menang
  atas pola slug).
- Ketikan search menyinkronkan URL lewat `replaceState` (tidak pernah push),
  jadi satu tap back menutup search.
- Route catch-all `[...slug]` melayani deep link.
- `onClose()` di DetailsModal / WatchModal / SearchModal dihapus supaya
  fungsi navigasi App yang menguasai penutupan.

## Verification
- Lokal: home / detail / stream / search 200 (server curl; browser agent
  tidak bisa membuka localhost karena blok private-address, jadi flow
  klik/back lokal tidak terverifikasi).
- Production setelah deploy (tes browser, 8/8 PASS): detail →
  `/link-click-season-3/`, episode →
  `/link-click-season-3-episode-01-subtitle-indonesia/`, back → detail,
  back → home, ketik search → `/?s=tales%20of%20herding%20gods`, back dari
  search → home, deep link `/tales-of-herding-gods/` buka detail
  (106 episode), tanpa 404.
- Catatan: tes browser pertama (sebelum push) sempat melaporkan perilaku
  lama — itu build lama, bukan bukti kode baru gagal (chunk check
  mengonfirmasi bundle lama masih terlayani saat itu).

---

# FIX_LOG — Dailymotion Forbidden (player geo xid0t)

**Tanggal:** 2026-10-31
**Commit:** `edf5664`
**Komponen:** `src/lib/mirrors.ts`, `src/lib/mirrors.test.ts`

## Symptom
Server Dailymotion [Ads] menampilkan frame hitam bertuliskan "Forbidden":
tidak ada UI player, tidak ada tombol play. Terjadi di ep 01
(`k6AUoMk8t5OzcvBKv8o`) dan ep 105 (`k3uwIc6cJbu3KvLSFzY`) Tales of
Herding Gods. Server lain (OK.ru ep 105, durasi 16:26) jalan, jadi
mekanisme ganti server-nya sendiri tidak rusak.

## Root Cause
Bug di kode sendiri, bukan blokir Dailymotion terhadap situs ini.
Anichin menyajikan Dailymotion sebagai
`geo.dailymotion.com/player/xid0t.html?video=<id>` (player ID `xid0t`
konstan di semua episode, diverifikasi dari opsi `select.mirror` yang
di-decode base64 di `anichinScraper.ts` ~baris 280–290). Tapi
`normalizeMirrors()` menulis ulang semua URL Dailymotion ke
`www.dailymotion.com/embed/video/<id>` dengan asumsi yang salah bahwa
bentuk itu redirect ke player yang sama — bentuk www itulah yang kena
Forbidden.

Yang sudah dicoba dan TIDAK memperbaiki www embed: spoof Referer
(anichin, donghua, tanpa referer — semua 403), fetch manifest dari
metadata API (403 dari container), dan `referrerPolicy="no-referrer"`
(malah memicu `PLAYER_ERR_EMPTY_EMBEDDER`). Proxy / rotasi IP / Playwright
di sisi server juga tidak akan memperbaiki playback sisi klien, karena
video diambil browser pengguna, bukan server.

## Fix
- `normalizeMirrors()` sekarang menulis ulang semua URL Dailymotion ke
  `https://geo.dailymotion.com/player/xid0t.html?video=<id>`.
- `mirrors.test.ts` diperbarui mengikuti bentuk baru.
- `normalizeMirrors` dipakai bersama oleh `donghuaServer.ts` (route server)
  dan `donghuaApi.ts` (client), jadi satu fix menutup kedua jalur.

## Verification
- `node --test src/lib/mirrors.test.ts` 5/5 pass, `tsc --noEmit` clean,
  `npm run build` OK.
- API lokal ep 105 mengembalikan Dailymotion sebagai URL geo xid0t.
- Deploy `edf5664` sempat GAGAL di Workers (bukan karena fix ini — lihat
  entri font di bawah), jadi verifikasi production menunggu deploy
  berikutnya.

---

# FIX_LOG — Font self-hosted (perbaiki gagal deploy Workers)

**Tanggal:** 2026-10-31
**Commit:** `37edf3d`
**Komponen:** `src/app/layout.tsx`, `src/app/fonts/Inter.woff2`, `src/app/fonts/Outfit.woff2`

## Symptom
Deploy `edf5664` di Cloudflare Workers gagal. Build pertama (`bun run
build`, plain `next build`, Next 15.5.25) SUKSES dengan semua route
terdaftar, tapi `npx wrangler deploy` lalu menjalankan migrasi OpenNext
otomatis di lingkungan build (repo tidak punya wrangler.jsonc): membuat
wrangler.jsonc di sana, menginstal @opennextjs/cloudflare 1.20.15,
menulis ulang script package.json, menaikkan Next ke 15.5.28 di lingkungan
itu, lalu rebuild lewat `npx opennextjs-cloudflare build`. Build kedua
inilah yang gagal.

## Root Cause
Build kedua gagal di loader `next/font/google` pada `layout.tsx`:
`TypeError: Cannot read properties of null (reading '1')` di
`loader.js:122:78` — regex ekstensi
`/\.(woff|woff2|eot|ttf|otf)$/` atas URL file Google Fonts yang diambil
saat build tidak bisa di-parse. Fetch Google Fonts saat build rapuh di
lingkungan build Workers; deploy sebelumnya lolos langkah ini karena
keberuntungan/timing, bukan karena konfigurasinya stabil. Setup
double-build + migrate per-deploy juga rapuh, tapi bukan penyebab langsung
gagalnya.

## Fix
- Font Inter + Outfit (subset latin U+0000-00FF, variable, 48KB + 32KB)
  diunduh dari Google Fonts CSS2 API dan di-commit di `src/app/fonts/`.
  Google kini menyajikan satu file variable yang identik untuk semua
  weight (md5-identik antar weight), jadi satu file per family cukup.
- `layout.tsx` pindah dari `next/font/google` ke `next/font/local` dengan
  nama variabel CSS yang sama (`--font-inter`, `--font-outfit`),
  `display: 'swap'`, `weight: '100 900'`. `globals.css` memakai variabel
  yang sama, jadi desain tidak berubah.
- Build Workers tidak lagi fetch font dari Google sama sekali.

## Verification
- `tsc` clean, `npm run build` sukses, font ter-emit ke
  `.next/static/media` (2 file woff2), tidak ada referensi Google Fonts
  tersisa di chunk aplikasi.
- Deploy ulang dari dashboard BERHASIL. Production (sekarang `37edf3d`):
  API ep 105 mengembalikan Dailymotion sebagai URL geo xid0t, HTML home
  tanpa referensi Google Fonts (2 file woff2 lokal ter-load), deep link
  detail `/tales-of-herding-gods/` tetap 200.
- Tes browser production: iframe Dailymotion geo xid0t, UI player
  ter-load (judul, label Dailymotion, preview, tombol play, kontrol), frame
  "Forbidden" HILANG. Playback di browser datacenter tetap error
  ("periksa koneksi internet", timer 0:00) — sama seperti tes anichin.my
  di lingkungan yang sama — dan playback di HP pengguna (IP rumahan)
  dikonfirmasi JALAN. Jadi error datacenter itu blok IP datacenter dari
  Dailymotion, bukan masalah situs.

---

# FIX_LOG — Detail & genre anichin.my rusak (permalink loop / 404)

**Tanggal:** 2026-11-06
**Komponen:** `server/anichinScraper.ts`

## Symptom
Detail series dan halaman genre jatuh ke data fallback statis (cover svg,
judul donghub palsu). Home, search, schedule, dan episode masih jalan.

## Root Cause
Kerusakan di sisi anichin.my: `/series/<slug>/` merespons 301 ke URL
yang sama (loop, `x-redirect-by: Rank Math`), sehingga fetch timeout
9 detik; `/genres/<slug>/` dan `/series/` merespons 404. Link di situs
mereka sendiri juga rusak.

## Fix
- Detail diambil lewat query var WordPress `/?anime=<slug>` (render
  halaman series yang sama, tanpa rewrite rule). `url` yang dikembalikan
  tetap `/series/<slug>/`.
- Genre diambil lewat filter `/?page=N&post_type=anime&genre[0]=<slug>&order=update`;
  `hasNextPage` dari link `.hpage a.r` (halaman filter tidak memberi
  jumlah total halaman).

## Verification
- API lokal: detail Renegade Immortal 165 episode, BTTH S5 218 episode,
  genre action 20 hasil + next page, romance page 2 berbeda dari page 1,
  episode 165 dengan 5 mirror + prev/series terisi, home 20/22/23.

---

# FIX_LOG — Deploy production Workers gagal sejak PR #4

**Tanggal:** 2026-11-07
**Komponen:** `open-next.config.ts` → `cloudflare/open-next.config.ts`, `wrangler.jsonc`, `package.json`

## Symptom
Workers Builds untuk `main` gagal di setiap merge sejak PR #4 (`bf87abf`)
dan PR #5 (`a359389`, PWA), sementara build branch (`versions upload`)
sukses dan preview URL-nya jalan. Production tertahan di build 31 Oktober
(`2d074f4`): `/manifest.webmanifest`, `/sw.js`, dan ikon PWA masih dijawab
HTML aplikasi, dan perbaikan detail/genre PR #4 juga belum live.

## Root Cause
PR #4 menambahkan `open-next.config.ts` di root dan custom build
`npx opennextjs-cloudflare build` di `wrangler.jsonc`. Pada `wrangler deploy`
(perintah deploy production), wrangler 4.158 mendeteksi proyek OpenNext
(next.config + `open-next.config.ts` di root + paket `@opennextjs/cloudflare`)
lalu memanggil `opennextjs-cloudflare deploy` SEBELUM custom build dijalankan
(`maybeDelegateToOpenNextDeployCommand` dipanggil sebelum `getEntry` →
`runCustomBuild`). Build command Workers Builds tidak menjalankan build
OpenNext (tercatat `bun run build` = `next build`), jadi `.open-next/` belum
ada dan OpenNext berhenti dengan `Could not find compiled Open Next config,
did you run the build command?`. `wrangler versions upload` (branch
non-produksi) tidak punya delegasi ini, jadi custom build tetap jalan.

## Fix
- `open-next.config.ts` dipindah ke `cloudflare/open-next.config.ts`
  (wrangler hanya mendeteksi file di root), sehingga `wrangler deploy`
  menjalankan custom build lalu deploy, sama seperti `versions upload`.
- Custom build di `wrangler.jsonc` dan script `preview`/`deploy`/`upload`
  memakai `--openNextConfigPath cloudflare/open-next.config.ts`.

## Verification
- Reproduksi lokal (wrangler 4.158.0, tanpa `.open-next`, `CI=true`, tanpa
  kredensial). Sebelum fix: `OpenNext project detected, calling
  opennextjs-cloudflare deploy` → `Could not find compiled Open Next config`
  (exit 1). Sesudah fix: tidak ada delegasi, custom build OpenNext jalan,
  `.open-next/worker.js` + aset PWA terbentuk, berhenti hanya di langkah
  autentikasi (`CLOUDFLARE_API_TOKEN` memang tidak ada di sandbox).
- Log build Cloudflare tidak bisa dibuka dari sandbox, jadi penyebab di CI
  disimpulkan dari reproduksi + pola sukses/gagal; konfirmasi akhirnya
  adalah build production setelah merge.

## Catatan
- Jangan kembalikan `open-next.config.ts` ke root (mis. lewat
  `opennextjs-cloudflare migrate`) kecuali build command di dashboard juga
  diubah ke `npx opennextjs-cloudflare build`.
- `npx opennextjs-cloudflare build` manual wajib memakai flag
  `--openNextConfigPath` (atau pakai `npm run preview` / `deploy` / `upload`).
