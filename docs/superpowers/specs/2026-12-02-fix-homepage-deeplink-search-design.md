# Perbaikan : alamat palsu, Ctrl+F tidak konsisten, riwayat sebelum menonton

**Tanggal:** 2026-12-02
**Sumber:** laporan uji pengguna (P0 + P1/P2 terpilih)

## Intent
Laporan uji menemukan tiga masalah yang membuat situs sulit dipakai bersama
orang lain dan sulit dipercaya:

1. Deep link detail/episode/search hanya membuka *modal di atas beranda*.
   URL berubah (mis. `/battle-through-the-heavens-season-5/`), tab title benar,
   tapi isinya tetap beranda. Reload sama saja: server merender beranda, view
   baru dibuka setelah hidrasi. `/tidak-ada-12345/` juga menampilkan beranda
   (soft-404). Bukaan langsung episode pernah kena Cloudflare 1102 (Worker
   kehabisan resource) — berhubungan dengan beban render per-permintaan.
2. Pencarian tidak deterministik: "Battle Through The Heavens" pertama dapat
   8 hasil, setelah kembali dari episode/detail jadi 0 hasil.
3. "Lanjutkan Menonton" sudah berisi sebelum menonton, dan episode yang sama
   bisa muncul dua kali.

## Goals
- Halaman detail, episode, dan pencarian **dirender server-side** di URL-nya
  sendiri: isi ada sebelum JS jalan, judul tab benar, dan share/reload memberi
  tampilan yang sama.
- Slug yang tidak dikenal → halaman 404 sungguhan (`notFound()`), minimal
  beban Worker untuk path yang tidak ada.
- Pencarian punya satu jalur data yang deterministik: hasil yang sama untuk
  query yang sama, dari halaman `/?s=` maupun modal.
- Riwayat menonton hanya diisi setelah user benar-benar menekan play, tanpa
  duplikat.

## Non-Goals
- Bukan perombakan visual; tampilan detail/episode/search tetap memakai
  komponen yang ada (`DetailsModal`, `WatchModal`, `SearchModal`).
- Tidak mengubah scraper, sumber data, urutan mirror, atau proxy gambar.
- Tidak menyentuh klaim footer, typo judul (dari sumber), rating,
  skeleton, perbaikan jumlah episode dari data anichin — semua itu data /
  polish terpisah.
- Tidak menambah library, database, atau layanan cache eksternal.

## Constraints
- Deploy utama Cloudflare Workers via OpenNext. `wrangler.jsonc` sumber
  kebenaran; isolasi memori tidak boleh diandalkan untuk cache (cache Map
  yang ada hanya "best effort" per isolate).
- `src/App.tsx` adalah satu-satunya shell klien; navigasi modal (pushState +
  popstate) sudah ada dan dipakai tombol back.
- Tanpa JS, konten harus tetap terbaca (SSR).
- Pola API internal: satu endpoint `GET /api/donghua?action=...`, respons
  `{ status, data }`.

## Approaches yang dipertimbangkan

**A. Halaman server + komponen view bersama (dipilih).**
Route `/[slug]` (detail/episode) dan `/?s=` melakukan `getDonghua(...)` di
server, lalu merender komponen tampilan yang sama dengan modal. Butuh: satu
komponen "view" yang bisa dirender di server (data dioper sebagai prop) dan
dipakai ulang oleh modal klien (fetch sendiri). Navigasi in-app tetap memakai
pushState/modal sehingga tidak ada full reload.
- Kelebihan: deep link nyata, SEO/OG benar, bisa `notFound()`, beban
  per-request sama seperti sekarang (satu scrape + satu endpoint).
- Kekurangan: `DetailsModal`/`WatchModal` harus dipecah jadi "presentational"
  + "data loader" — sentuhan di 2 komponen besar.

**B. Proxy saja + meta refresh.** Tanpa memecah komponen: server hanya
mengirim shell, tetapi halaman deep link mengembalikan HTML minimal berisi
meta/OG. Ditolak: isi tetap kosong sampai JS, soft-404 tetap ada, dan laporan
secara eksplisit meminta render server-side.

**C. Rewrite/Edge middleware ke route dinamis.** Menolak: routing sudah
dinamis; masalah bukan di routing, tapi di render.

## Rancangan (A)

### 1. Halaman detail & episode dirender server (`src/app/[slug]/page.tsx`)
- Ganti `src/app/[...slug]/page.tsx` dengan `src/app/[slug]/page.tsx`
  (satu segmen: slug series atau slug episode, keduanya tanpa slash).
- `generateMetadata`: tetap `metadataForSlug`; tambah tipe `notFound` bila
  data tidak ada.
- Server: tentukan tipe view dari pola slug (`/-episode-\d+/i` → episode,
  selain itu detail). Panggil `getDonghua('episode' | 'detail', { slug })`.
  Jika gagal **dan** data hasilnya fallback kosong (mis. `episodes` kosong
  untuk detail, `mirrors` kosong untuk episode) → `notFound()`.
- Render `<App initialHomeData={null} initialView={{ kind, data }} />`:
  shell tetap, hanya tidak memuat beranda di atas lipatan untuk view
  non-beranda.

### 2. Halaman pencarian (`src/app/page.tsx`)
- Baca `?s=`; jika ada, panggil `getDonghua('search', { query })` di server
  dan oper `initialView = { kind: 'search', query, data }`.
- Jika hasil kosong dan upstream gagal (bukan sekadar 0 hasil sah), jangan
  tampilkan "tidak ditemukan" yang menyesatkan: kirim `data: null` dan
  biarkan klien mencoba sekali lagi dengan `forceRefresh` (jalur yang sama).

### 3. `App.tsx` menerima `initialView`
- `initialView?: { kind: 'detail' | 'watch' | 'search', data: any }`.
- Render view dari `initialView` pada server; setelah mount, `applyUrlToState`
  tetap berlaku supaya back/forward konsisten.
- Modal yang sudah ada tetap dipakai untuk navigasi in-app, tetapi sekarang
  menerima `initialData` opsional sehingga view pertama tidak fetch ulang.
- `handleOpenDetail` / `handleHandleWatch` / `handleClose*` tidak berubah
  perilakunya (pushState/replaceState tetap).

### 4. Pencarian deterministik
- Satu jalur: modal dan halaman `?s=` sama-sama memanggil
  `donghuaApi.search(query)` → `/api/donghua?action=search`.
- Akar inkonsistensi: `getDonghua('search')` melempar ke fallback statis saat
  upstream mengembalikan 0 hasil, sehingga hasil bergantung pada cache Map
  per-isolate dan waktu. Ubah: 0 hasil sah **adalah** hasil (`results: []`),
  hanya error jaringan/parse yang memakai fallback.
- `SearchModal` memakai `queryKey` yang sama dengan halaman (huruf kecil,
  trimmed) dan tidak lagi mengosongkan hasil saat query sama pada reopen.

### 5. Riwayat menonton
- `WatchModal`: panggil `onSaveHistory` hanya setelah user menekan tombol
  play / player benar-benar dimuat (bukan saat data stream selesai fetch).
- `App.tsx`: dedup berdasarkan `seriesSlug + episodeNumber` (bukan hanya
  `slug`), dan jangan menyimpan `progressPercent` palsu `40`; tampilkan bar
  hanya jika progress nyata ada.
- Hapus seed demo: data awal `donghub_watch_history` hanya dibaca, tidak
  diisi.

## Yang tetap dibiarkan (di luar cakupan)
- Deskripsi fallback di `FeaturedRail.tsx`, jumlah episode dari data,
  poster Jadwal, typo, rating di kartu, skeleton, padding bottom nav, klaim
  footer. Dicatat sebagai tugas terpisah.
