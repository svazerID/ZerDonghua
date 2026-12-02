import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDonghua } from '@/lib/donghuaServer';
import { metadataForSlug } from '@/lib/ogMeta';
import { isDetailEmpty, isEpisodeEmpty, viewKindForSlug } from '@/lib/routing';
import App from '@/App';

// Detail / episode have their own URL and are rendered on the server, so a
// shared or reloaded deep link shows the title that the URL names instead of
// the homepage with a modal opened after hydration.
//
// ponytail: one segment only. The old catch-all rendered the homepage for any
// nested path, which turned unknown slugs into soft 404s; nested paths now
// 404. Add a nested route only if a real page ever needs one.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return metadataForSlug([slug]);
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;
  const kind = viewKindForSlug(slug);

  let data: any = null;
  try {
    data = await getDonghua(kind === 'watch' ? 'episode' : 'detail', { slug });
  } catch (err) {
    console.error(`Failed to load ${kind} for /${slug}:`, err);
  }

  const empty = kind === 'watch' ? isEpisodeEmpty(data) : isDetailEmpty(data);
  if (empty) notFound();

  // Home data is not needed above the fold here; the shell fetches it after
  // mount only if the user navigates back to the homepage.
  return <App initialHomeData={null} initialView={{ kind, slug, data }} />;
}
