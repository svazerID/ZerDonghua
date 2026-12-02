import Link from 'next/link';

export const metadata = { title: 'Halaman tidak ditemukan' };

// Real 404 for unknown slugs (previously the catch-all rendered the homepage).
export default function NotFound() {
  return (
    <main className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center px-6 text-center space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-mute">404</p>
      <h1 className="text-2xl sm:text-3xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-mute max-w-md">
        Judul atau episode yang Anda buka tidak tersedia. Mungkin URL-nya salah,
        atau judulnya sudah pindah.
      </p>
      <Link href="/" className="px-5 py-2.5 rounded-btn bg-accent text-white text-sm font-semibold">
        Kembali ke beranda
      </Link>
    </main>
  );
}
