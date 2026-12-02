# Design: Rombak Frontend ZerDonghua — Editorial Persis-Platform

Tanggal: 2026-12-02
Status: menunggu approval
Arah terpilih: **A — Editorial persis-platform** (poster jadi fokus, UI mengalah).

## Tujuan

Menghapus penanda "AI slop" dari antarmuka dan menggantinya dengan bahasa visual
yang konsisten: tipis, tenang, tipografi sebagai pemandu, poster sebagai bintang.
Menambah lapisan motion yang halus dan disengaja, bukan dekorasi.

## Non-tujuan

- Tidak mengubah palet, token warna, font, atau mode gelap/terang yang ada.
- Tidak mengubah routing, fetching, state, bentuk data, atau API.
- Tidak menambah dependency (motion, lucide, tailwind sudah ada).
- Tidak mengubah PWA (`public/sw.js`), metadata OG, atau proxy gambar.
- Tidak menganimasikan `<iframe>` player.
- Tidak menambah halaman/section baru.

## Anti-goal (gagal kalau terjadi)

- Glassmorphism, blob blur besar, gradient ungu-teal, emoji sebagai ikon.
- Kartu yang bergeser/naik saat hover di semua tempat (satu bahasa gerak saja).
- Lebih dari satu chip di atas poster, atau teks kecil berwarna-warni bertumpuk.
- Animasi yang menahan konten (konten harus terbaca tanpa JS/gerak).

## Aturan visual (kontrak)

1. **Radius satu skala.** Panel & kartu `12px`, tombol/input `8px`, `full` hanya
   untuk indikator/avatar/pil kecil. Tidak ada lagi campuran `rounded-xl/2xl/3xl`.
2. **Bayangan nyaris nol.** Pemisah = `border-line`. Elevasi dideklarasikan sekali:
   border **atau** shadow, tidak dua-duanya. Shadow hanya untuk lapisan mengambang
   (drawer, dropdown, bottom nav) dan wajib punya offset + blur lembut.
3. **Poster bersih.** Gradient overlay hanya 40% bawah untuk teks episode.
   Maksimal 1 badge kiri-atas (rank **atau** hot) dan 1 label kiri-bawah (episode).
   `type`/`subStatus` pindah jadi teks di bawah judul, bukan chip di atas gambar.
4. **Judul section tanpa eyebrow.** Judul `font-display` besar langsung jadi
   pembuka, tanpa label kapital kecil di atasnya (dilarang oleh craft floor:
   "no brief earns it back"). Pemandu section datang dari judul itu sendiri plus
   garis aksen tipis. Kotak ikon berwarna dihapus.
5. **Hover satu bahasa.** Gambar `scale(1.02)`, judul ke aksen + garis bawah 2px,
   kartu tidak bergeser. Aktif `scale(0.995)`.
6. **Hero tanpa dekorasi.** Full-width dalam radius panel, tanpa blob, gradient
   hanya kiri + bawah. Meta sebagai baris kapital, bukan tumpukan chip.
7. **Header tenang.** Latar solid `bg-canvas`, garis bawah muncul setelah scroll.
   Nav aktif = indikator garis (`layoutId`), bukan kotak aksen penuh.
8. **Fokus & sentuh.** `focus-visible` ring aksen di semua kontrol, target sentuh
   minimal 44px di mobile.

## Motion (lapisan yang sudah ada, ditambah sedikit)

- `Reveal` dipertahankan apa adanya: fade + naik 12px, `once`, hormati reduced motion.
- **Baru — hero:** crossfade judul (0.3s) + gambar bergerak `scale 1 → 1.04`
  selama 7s (sinkron dengan autoplay). Dimatikan saat reduced motion.
- **Baru — grid:** stagger 40ms antar kartu memakai prop `delay` milik `Reveal`.
- **Baru — indikator nav desktop:** `layoutId` seperti bottom nav mobile.
- **Baru — judul section:** garis aksen tumbuh dari 0 → penuh (0.4s) saat reveal.
- Easing tunggal: `[0.22, 1, 0.36, 1]`. Durasi 0.3–0.6s. Tidak ada bounce,
  parallax, scroll-jacking, atau animasi berulang di luar autoplay hero.

## Pendekatan yang dipertimbangkan

- **A. Editorial (dipilih).** Perubahan terkonsentrasi di token + komponen kartu,
  hero, header, dan header section. Risiko rendah, hasil terbaca sebagai produk
  nyata, tidak butuh dependency baru.
- B. Neo-brutalist — ditolak: bertabrakan dengan token ungu dan cepat terasa tren.
- C. Glass/depth — ditolak: bentuk slop paling umum, blur berat di HP kelas bawah.

## Cakupan perubahan

Token & primitif:
- `src/app/globals.css` — tambah token radius (`--radius-card`, `--radius-btn`).
  Tidak menyentuh reset, warna, atau `@layer base` yang ada.
- `src/components/SectionHeading.tsx` — **baru**, satu header section (label +
  judul + aksi kanan). Menggantikan header duplikat di 8 section, jadi total
  baris kode turun.

Komponen yang diubah:
- Kartu: `DonghuaCard.tsx`, `DonghuaCardSmall.tsx`
- Hero: `SpotlightHero.tsx`
- Shell: `Header.tsx`, `MobileBottomNav.tsx` (minor), `App.tsx` (spacing grid)
- Section: `FeaturedRail.tsx`, `LatestUpdatedSection.tsx`,
  `PopularSliderSection.tsx`, `OngoingSliderSection.tsx`, `GenreRailSection.tsx`,
  `HomeGenreShowcase.tsx`, `HomeScheduleSection.tsx`,
  `ContinueWatchingSection.tsx`, `PortalStatsBanner.tsx`, `Footer.tsx`
- Overlay: `DetailsModal.tsx`, `SearchModal.tsx`, `WatchlistDrawer.tsx`,
  `WeeklySchedule.tsx`, `WatchModal.tsx` — hanya radius, border, header, tombol.
  Struktur dan logika tidak diubah.

Tidak diubah: `SafeImage`, `Reveal`, `ZerDonghuaLogo`, `ServiceWorkerRegister`,
`lib/*`, `services/*`, `server/*`, `app/api/*`.

## Keputusan builder (menutup builder check)

1. **Target sentuh di dalam poster.** Visual tombol tetap kecil (32px), area
   sentuh diperluas ke 44px lewat pseudo-element transparan (`::before -inset-1.5`).
   Jadi aksesibilitas terpenuhi tanpa memakan poster. Aturan 44px penuh hanya
   untuk nav, tombol primer, dan kontrol form.
2. **Cakupan `SectionHeading` = 8 section bertitel:** `FeaturedRail`,
   `LatestUpdatedSection`, `PopularSliderSection`, `OngoingSliderSection`,
   `GenreRailSection`, `HomeGenreShowcase`, `HomeScheduleSection`,
   `ContinueWatchingSection`. `PortalStatsBanner` (banner, tanpa judul),
   `Footer`, dan `GenreBar` (tanpa judul) tidak memakai komponen ini.
   API: `{ label, title, description?, actions? }`. `actions` satu baris di
   kanan pada desktop, turun ke bawah pada mobile. Klaster filter besar
   (`LatestUpdatedSection`: pill + cari + toggle + panah) dipisah: toggle
   tampilan & panah masuk `actions`, baris filter jadi baris sendiri di bawah
   header. `PopularSliderSection`: 4 tab timeframe masuk `actions`.
3. **Hero mempertahankan keduanya:** gambar latar full-bleed (satu-satunya
   visual di mobile) dan kolom poster desktop. Yang dibuang hanya blob
   `blur-3xl` dan gradient kanan; gradient disederhanakan jadi kiri + bawah.
4. **Metadata palsu dihapus.** `type: '3D Donghua'` / `'3D Cultivation'` dan
   `status: 'Ongoing'` yang di-hardcode di `SpotlightHero`/`FeaturedRail` tidak
   lagi dirender — data karangan yang tampil sebagai metadata asli justru
   penanda slop. `type` hanya dirender bila datang dari item API. Chip genre di
   kartu dihapus (2 chip = noise); genre tetap tersedia di halaman detail.
5. **`GenreBar` masuk scope**, hanya perubahan radius pill + fokus ring.
   Tanpa itu aturan radius akan terlihat pincang tepat di elemen pertama
   setelah hero.

## Ukuran pekerjaan

Satu paket, bukan proyek terpisah: perubahan visual konsisten di satu bahasa
desain. Estimasi sedang — sekitar 20 file, mayoritas diff kelas Tailwind dan
markup header section.

## Verifikasi

1. `npm run lint`
2. `npm run build` (memastikan tidak ada kelas/token salah dan SSR aman)
3. Cek manual: light/dark, 360px & 1440px, reduced motion aktif, keyboard focus,
   autoplay hero, drawer & modal terbuka.
