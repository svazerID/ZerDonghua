# Rombak Frontend Editorial — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti bahasa visual frontend ZerDonghua ke gaya editorial persis-platform: tipis, tenang, poster sebagai fokus, motion halus dan disengaja.

**Architecture:** Perubahan terkonsentrasi pada token radius di `globals.css`, satu komponen baru `SectionHeading.tsx` yang menggantikan header section duplikat, lalu penyesuaian kelas/markup di kartu, hero, header, section, dan overlay. Tidak ada perubahan data, routing, API, atau dependency. Semua animasi memakai `motion` yang sudah terpasang dan hormati reduced motion.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, `motion` (motion/react), lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-02-frontend-redesign-design.md`

## Global Constraints

- Jangan ubah token warna, palet, font, atau skema light/dark di `globals.css`.
- Jangan ubah routing, fetching, bentuk data, `src/types.ts`, `src/services/*`, `server/*`, `src/app/api/*`.
- Jangan menambah dependency. Jangan menambah library UI/ikon/font.
- Semua file/komponen tetap berbahasa Indonesia untuk teks UI, komentar pendek menjelaskan "mengapa".
- Radius: panel/kartu `12px`, tombol/input `8px`, `rounded-full` hanya untuk indikator/avatar/pil kecil.
- Tidak ada eyebrow/kicker/label kapital di atas judul section (dilarang craft floor).
- Bayangan hanya untuk lapisan mengambang (drawer, dropdown, bottom nav, modal).
- Setiap animasi wajib aman saat reduced motion (pakai `MotionConfig reducedMotion="user"` yang sudah ada atau cek `useReducedMotion`).
- Teks harus terbaca tanpa JS: jangan pernah render dengan `opacity: 0` permanen dari SSR.
- Jangan sentuh `src/components/SafeImage.tsx`, `Reveal.tsx`, `ZerDonghuaLogo.tsx`, `ServiceWorkerRegister.tsx`, `src/lib/*`, `public/*`.

## Review Focus

- **Konten terbaca tanpa gerak.** Section yang dibungkus `Reveal` dan kartu dengan stagger tidak boleh tertinggal transparan saat OS meminta reduced motion atau saat IntersectionObserver tidak ada.
- **Kartu di layar 360px.** Poster bersih + target sentuh 44px via pseudo-element tidak boleh saling menutupi atau memicu scroll horizontal.
- **Hero saat autoplay 7 detik.** Crossfade judul dan slow zoom tidak boleh berkedip, tidak boleh restart aneh saat tab kembali aktif, dan tidak boleh membuat layout bergeser.
- **Metadata palsu hilang tanpa merusak layout.** Setelah `type`/`status` hardcoded dan chip genre dibuang, tinggi kartu tetap rapi di grid dan rail.
- **Kontras di dark mode.** Teks sekunder `text-mute` dan garis aksen harus tetap ≥4.5:1 di `#06060b`, dan state fokus keyboard terlihat di kedua tema.

---

### Task 1: Token radius + primitif fokus

**Files:**
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: token yang sudah ada (`--c-*`, `--font-*`).
- Produces: `--radius-card: 12px`, `--radius-btn: 8px`, dan utilitas `@theme inline` `--radius-card` / `--radius-btn` sehingga `rounded-card` dan `rounded-btn` bisa dipakai.

- [ ] **Step 1: Tambah token radius**

Di `@theme inline` setelah blok `--color-*`, tambahkan pemetaan radius; di blok `:root` tambahkan nilai. Nilai sama untuk light/dark (radius tidak bergantung tema), jadi cukup di `:root`.

```css
/* di @theme inline */
--radius-card: 12px;
--radius-btn: 8px;
```

- [ ] **Step 2: Tambah aturan fokus global yang tidak mengganggu**

Tambahkan di `@layer base` setelah aturan `body`:

```css
:where(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--c-accent-soft);
  outline-offset: 2px;
  border-radius: var(--radius-btn);
}
```

- [ ] **Step 3: Verifikasi kelas ter-generate**

Run: `npm run build`
Expected: build sukses tanpa error; `rounded-card`/`rounded-btn` dikenali Tailwind v4 (bila tidak, lanjut pakai nilai arbitrary `rounded-[12px]` di task berikut — catat di commit).

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css
git commit -m "tambah token radius dan fokus global"
```

---

### Task 2: Komponen `SectionHeading`

**Files:**
- Create: `src/components/SectionHeading.tsx`
- Test: tidak ada test unit; verifikasi lewat `npm run build` di Task 3 dan seterusnya.

**Interfaces:**
- Consumes: tidak ada.
- Produces:
  ```ts
  export const SectionHeading: React.FC<{
    label: string;
    title: string;
    description?: string;
    actions?: React.ReactNode;
    className?: string;
  }>;
  ```

- [ ] **Step 1: Tulis komponen**

Struktur: judul `font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-ink` (tanpa eyebrow), dengan garis aksen 2px di bawah judul yang tumbuh (`motion.span` `scaleX` 0→1, `once`, `useReducedMotion` → garis penuh statis), deskripsi `text-xs sm:text-sm text-mute max-w-[65ch]`, dan slot `actions` `shrink-0`. Layout `flex flex-col gap-3 md:flex-row md:items-end md:justify-between`. Tanpa kotak ikon berwarna, tanpa shadow.

- [ ] **Step 2: Verifikasi render diam**

Run: `npm run build`
Expected: sukses. Kalau `motion.span` dengan `useReducedMotion` membuat garis tidak pernah muncul saat reduced motion, render garis penuh statis (`scaleX: 1`) di cabang itu — jangan biarkan garis tersembunyi permanen.

- [ ] **Step 3: Commit**

```bash
git add src/components/SectionHeading.tsx
git commit -m "tambah komponen SectionHeading editorial"
```

---

### Task 3: Kartu poster — `DonghuaCard`

**Files:**
- Modify: `src/components/DonghuaCard.tsx`
- Modify: `src/components/DonghuaCardSmall.tsx`

**Interfaces:**
- Consumes: `SectionHeading` tidak dipakai di sini; `--radius-card` dari Task 1.
- Produces: perilaku kartu yang sama (props tidak berubah): `motion.div` tanpa `y: -3`; gambar `scale(1.02)`; judul bergaris bawah aksen saat hover; maksimal 1 badge kiri-atas; 1 label episode kiri-bawah; tanpa chip genre; target sentuh 44px via pseudo-element.

- [ ] **Step 1: Bersihkan lapisan poster**

Ganti `motion.div` hover dari `{ y: -3 }` menjadi tanpa transform kartu (cukup `whileTap={{ scale: 0.995 }}`). Simpan `transition` spring yang ada. Kelas kartu: `rounded-card bg-surface border border-line hover:border-line-strong` (hapus `hover:bg-elevated`, `hover:shadow-lg`).

- [ ] **Step 2: Kurangi overlay dan badge**

- Gradient bawah diturunkan menjadi `from-black/85 via-black/25 to-transparent`.
- Pertahankan hanya: rank (`#n`) **atau** `HOT` di kiri-atas (jika keduanya ada, tampilkan rank saja), dan label episode (`item.episode`) di kiri-bawah. Bila tidak ada episode, tampilkan `item.status` sebagai teks `text-white/85` tanpa kotak.
- Hapus blok chip `subStatus` dan `rating` dari atas poster; hapus seluruh `<div>` chip genre di bawah judul.
- `item.type` hanya dirender bila ada nilainya, sebagai teks `text-[10px] uppercase tracking-wider text-faint` di baris metadata bawah judul.

- [ ] **Step 3: Target sentuh 44px dan hover judul**

- Tombol bookmark: visual `p-2 rounded-btn`; tambah kelas `before:absolute before:-inset-1.5 before:content-['']` dengan `relative`.
- Tombol play tengah: tetap muncul saat hover/focus-within; tambahkan `group-focus-within:opacity-100` agar bisa diakses keyboard.
- Judul: `group-hover:text-accent-soft` + `transition-colors`; tambahkan `span` garis bawah 2px yang `scaleX 0 → 1` saat hover (`after:` atau elemen absolut) — pilih satu, jangan dua-duanya.

- [ ] **Step 4: Samakan `DonghuaCardSmall`**

Ganti radius ke `rounded-card`, buang `hover:scale`/shadow berlebih, samakan bahasa hover.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint && npm run build`
Expected: keduanya sukses tanpa warning baru.

- [ ] **Step 6: Commit**

```bash
git add src/components/DonghuaCard.tsx src/components/DonghuaCardSmall.tsx
git commit -m "kartu poster editorial: badge minimal, hover halus"
```

---

### Task 4: Hero — `SpotlightHero`

**Files:**
- Modify: `src/components/SpotlightHero.tsx`

**Interfaces:**
- Consumes: props tidak berubah.
- Produces: hero full-bleed dalam `rounded-card`, latar dipertahankan, tanpa blob dan gradient kanan; crossfade judul + slow zoom gambar; meta sebagai baris kapital.

- [ ] **Step 1: Bongkar dekorasi**

- Hapus `<div className="... bg-accent/10 rounded-full blur-3xl" />`.
- Hapus gradient kanan (`bg-gradient-to-r ...`); sisakan gradient bawah satu lapis `from-black via-black/60 to-transparent` dan tambahkan `bg-gradient-to-t from-black/90` untuk memastikan teks terbaca.
- Ganti `rounded-2xl sm:rounded-3xl` → `rounded-card`, container pakai `border border-line`.

- [ ] **Step 2: Meta jadi baris kapital**

Ganti tumpukan tiga chip di atas judul menjadi satu baris: `Rekomendasi #n` (aksen, `text-[11px] uppercase tracking-[0.18em]`), lalu `•`, lalu `Sub Indo HD` sebagai teks `text-white/60` — hanya string yang benar-benar ada. Hapus chip `3D Cultivation` yang hardcoded.

- [ ] **Step 3: Motion hero**

- Gambar latar: bungkus dengan `motion.div` `key={current.slug}` dan animasi `scale: 1 → 1.04` dengan `duration: 7` (sinkron dengan interval autoplay), `ease: 'linear'`; jika `useReducedMotion()` maka tanpa animasi.
- Teks: pertahankan `AnimatePresence mode="wait"` yang ada, ganti transisi menjadi `{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }`.
- Indikator slide: aktif `w-6 bg-accent`, non-aktif `w-1.5 bg-white/25`, radius `rounded-full`.

- [ ] **Step 4: Tombol**

`Nonton Sekarang`: `rounded-btn`, tetap `bg-accent`. `Detail`: `rounded-btn bg-white/10 border-white/15`. Bookmark: `rounded-btn`. Tambah `focus-visible` sudah tercakup aturan global Task 1.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses. Cek tidak ada variabel/blob yatim yang tersisa (`grep -n "blur-3xl" src/components/SpotlightHero.tsx` → kosong).

- [ ] **Step 6: Commit**

```bash
git add src/components/SpotlightHero.tsx
git commit -m "hero editorial tanpa blob, motion sinkron autoplay"
```

---

### Task 5: Header + bottom nav

**Files:**
- Modify: `src/components/Header.tsx`
- Modify: `src/components/MobileBottomNav.tsx`

**Interfaces:**
- Consumes: props tidak berubah.
- Produces: header solid `bg-canvas`, garis bawah muncul setelah scroll; nav aktif jadi indikator garis (`layoutId="nav-indicator"`); radius `rounded-btn`.

- [ ] **Step 1: Header tenang**

- Ganti `bg-canvas/90 border-b border-line` menjadi `bg-canvas` dan `border-b` **hanya** saat `isScrolled`: `className={... ${isScrolled ? 'border-b border-line' : 'border-b border-transparent'}}`.
- Padding: `py-3` saat scroll, `py-4 sm:py-5` saat atas (pertahankan perilaku sekarang).
- Nav desktop: hapus `bg-surface p-1 rounded-2xl border border-line`; tombol nav jadi teks `text-mute hover:text-ink` dengan `relative` dan indikator `motion.span layoutId="nav-indicator"` berupa garis bawah 2px `--radius-full` saat aktif, bukan kotak `bg-accent text-white`.

- [ ] **Step 2: Kontrol kanan**

Semua tombol ikon: `rounded-btn border-line hover:border-line-strong`, hapus `bg-surface hover:bg-elevated` ganda (pakai `hover:bg-elevated` saja). Search trigger jadi lebih tipis: `border border-line bg-transparent`.

- [ ] **Step 3: Bottom nav**

Pertahankan floating dock + `layoutId="nav-active"`. Ganti `rounded-3xl` → `rounded-card`, item aktif dari `bg-accent/20 text-accent-soft` → `text-accent-soft` + indikator garis yang sudah ada. Shadow tetap (lapisan mengambang).

- [ ] **Step 4: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses.

- [ ] **Step 5: Commit**

```bash
git add src/components/Header.tsx src/components/MobileBottomNav.tsx
git commit -m "header tenang dan indikator nav garis"
```

---

### Task 6: Migrasi 3 section pertama ke `SectionHeading`

**Files:**
- Modify: `src/components/FeaturedRail.tsx`
- Modify: `src/components/LatestUpdatedSection.tsx`
- Modify: `src/components/PopularSliderSection.tsx`

**Interfaces:**
- Consumes: `SectionHeading` dari Task 2 (`{title, description?, actions?}`).
- Produces: pola header yang dipakai juga di Task 7.

- [ ] **Step 1: `FeaturedRail`**

Ganti blok header (ikon `Sparkles` + `<h2>` + badge "Masterpiece") dengan:

```tsx
<SectionHeading
  title="Rekomendasi Pilihan Editor"
  description="Serial donghua kultivasi & fantasi dengan rating tertinggi"
  actions={<panah kiri/kanan yang sudah ada, rounded-btn, tanpa shadow>}
/>
```

Panah: `rounded-btn border-line`, hapus `shadow`.

- [ ] **Step 2: `LatestUpdatedSection`**

Header: `title="Episode Terbaru"`, `description` yang ada, `actions={toggle tampilan + panah}`. Baris filter (`all`/`hot`/`sub` pills + input cari) dipindah ke div baris sendiri di bawah header dengan `flex flex-wrap gap-2 pt-1`. Pill aktif: `bg-ink text-canvas`, non-aktif `border border-line text-mute` — bukan aksen ungu.

- [ ] **Step 3: `PopularSliderSection`**

Header: `title` yang ada, `actions={4 tab timeframe}`. Tab aktif memakai garis bawah 2px + `text-ink`, bukan `bg-accent`.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses; ketiga section tampil tanpa kotak ikon berwarna.

- [ ] **Step 5: Commit**

```bash
git add src/components/FeaturedRail.tsx src/components/LatestUpdatedSection.tsx src/components/PopularSliderSection.tsx
git commit -m "section header editorial untuk rail, terbaru, populer"
```

---

### Task 7: Migrasi section sisanya + `GenreBar`

**Files:**
- Modify: `src/components/OngoingSliderSection.tsx`
- Modify: `src/components/GenreRailSection.tsx`
- Modify: `src/components/HomeGenreShowcase.tsx`
- Modify: `src/components/HomeScheduleSection.tsx`
- Modify: `src/components/ContinueWatchingSection.tsx`
- Modify: `src/components/GenreBar.tsx` (radius + fokus)
- Modify: `src/components/PortalStatsBanner.tsx`
- Modify: `src/components/Footer.tsx`

**Interfaces:**
- Consumes: `SectionHeading` dari Task 2.
- Produces: seluruh section memakai header yang sama.

- [ ] **Step 1: Migrasi 5 section bertitel**

`OngoingSliderSection`, `GenreRailSection`, `HomeGenreShowcase`, `HomeScheduleSection`, `ContinueWatchingSection` — masing-masing ganti header lokalnya dengan `SectionHeading`. Judul = judul section sekarang, tanpa label tambahan, deskripsi dipertahankan bila ada. Aksi kanan (mis. "Lihat semua", tab hari) masuk `actions`.

- [ ] **Step 2: `GenreBar`**

Tombol genre: `rounded-2xl` → `rounded-full` (badge pil sah), padding `px-4 py-2` dipertahankan, non-aktif `border border-line text-mute hover:text-ink`, aktif `bg-ink text-canvas border border-ink` — samakan dengan pill filter Task 6, bukan `bg-accent`. Jangan ubah logika pemilihan genre (`onSelectGenre`, `selectedGenre`).

- [ ] **Step 3: `PortalStatsBanner` dan `Footer`**

Keduanya tanpa judul section: hanya samakan radius (`rounded-card`), ganti `rounded-3xl/2xl`, dan hapus `shadow` berlebih. Footer: garis pemisah atas `border-t border-line`, teks `text-mute`.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses. Cek sisa radius lama: `grep -rn "rounded-3xl" src/components | grep -v MobileBottomNav` → kosong.

- [ ] **Step 5: Commit**

```bash
git add src/components/OngoingSliderSection.tsx src/components/GenreRailSection.tsx src/components/HomeGenreShowcase.tsx src/components/HomeScheduleSection.tsx src/components/ContinueWatchingSection.tsx src/components/GenreBar.tsx src/components/PortalStatsBanner.tsx src/components/Footer.tsx
git commit -m "section editorial sisanya dan genre bar"
```

---

### Task 8: Overlay — modal, drawer, player

**Files:**
- Modify: `src/components/DetailsModal.tsx`
- Modify: `src/components/SearchModal.tsx`
- Modify: `src/components/WatchlistDrawer.tsx`
- Modify: `src/components/WeeklySchedule.tsx`
- Modify: `src/components/WatchModal.tsx`

**Interfaces:**
- Consumes: token radius Task 1.
- Produces: radius & tombol konsisten; struktur, state, dan logika tidak berubah.

- [ ] **Step 1: Samakan radius dan border**

Semua panel: `rounded-2xl/3xl` → `rounded-card`. Tombol & input → `rounded-btn`. Overlay backdrop: `bg-black/70` (periksa nilai sekarang, jangan lebih pekat). Shadow panel tetap karena lapisan mengambang.

- [ ] **Step 2: `WatchModal` — jangan sentuh iframe**

Hanya ubah radius/border/tombol dan header modal. Jangan mengubah `iframe`, atribut `allow`, atau `referrerPolicy`. Verifikasi dengan `grep -n "iframe" src/components/WatchModal.tsx` sebelum dan sesudah, jumlah baris harus sama.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses.

- [ ] **Step 4: Commit**

```bash
git add src/components/DetailsModal.tsx src/components/SearchModal.tsx src/components/WatchlistDrawer.tsx src/components/WeeklySchedule.tsx src/components/WatchModal.tsx
git commit -m "samakan radius dan border overlay"
```

---

### Task 9: Stagger grid di `App.tsx`

**Files:**
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `Reveal` (prop `delay` sudah ada).
- Produces: section yang berurutan memakai `Reveal delay` bertingkat; tidak ada perubahan state/fetching.

- [ ] **Step 1: Terapkan delay bertingkat**

Pada blok `{!selectedGenre && (<>...)}` di sekitar baris 450–520, beri `delay` naik 0.04 per section (maks 0.16). Jangan menerapkan stagger pada kartu individual di dalam rail — rail sudah punya motion sendiri.

- [ ] **Step 2: Spacing**

Ganti `space-y-4 sm:space-y-6` → `space-y-8 sm:space-y-12` agar aturan editorial "section lebih lapang" terpenuhi; header hero padding tidak berubah.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint && npm run build`
Expected: sukses; scroll ke bawah tidak ada section yang tertinggal transparan saat reduced motion aktif.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "stagger reveal dan spacing section"
```

---

### Task 10: Verifikasi akhir & catatan

**Files:**
- Modify: `FIX_LOG.md` (tambah entri di atas, mengikuti format yang ada)

- [ ] **Step 1: Jalankan verifikasi penuh**

```bash
npm run lint
npm run build
node --test src/lib/mirrors.test.ts
```

Expected: lint & build sukses, 8 test lulus.

- [ ] **Step 2: Cek manual dengan dev server**

```bash
npm run dev
```

Periksa (catat hasil di entri FIX_LOG):
- 360px & 1440px: tidak ada scroll horizontal, kartu tidak terpotong.
- Light & dark: teks sekunder dan garis aksen terbaca, fokus keyboard terlihat.
- Reduced motion OS aktif: tidak ada konten transparan permanen, hero tidak bergerak.
- Hero autoplay 7s: crossfade mulus, tidak restart saat tab kembali.
- Modal/drawer: radius konsisten, iframe player tidak berubah perilaku.

- [ ] **Step 3: Tulis entri `FIX_LOG.md`**

Judul: `# FIX_LOG — Rombak frontend editorial (anti AI-slop)`. Isi: symptom (bahasa visual generik), root cause (radius/shadow/badge tidak berhierarki), fix (ringkas per kategori), verification (hasil lint/build/test + cek manual), skipped (opsi B/C desain), known ceiling (blur tidak dipakai sama sekali; poster tetap bergantung pada kualitas sumber gambar).

- [ ] **Step 4: Commit**

```bash
git add FIX_LOG.md
git commit -m "catat rombak frontend editorial di FIX_LOG"
```
