import type { Metadata } from 'next';
import { getLegalPage, LegalArticle, sanityLegalSource, type LegalSlug } from '@/features/legal';
import { AppConfig } from '@/shared/config/AppConfig';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { Footer } from '@/widgets/site-shell/presentation/Footer';
import { Header } from '@/widgets/site-shell/presentation/Header';

export async function createLegalMetadata(slug: LegalSlug): Promise<Metadata> {
  const { title, metaDescription, path } = await getLegalPage(slug, sanityLegalSource);
  return createPageMetadata({
    title: `${title} | ${AppConfig.name}`,
    description: metaDescription,
    path,
  });
}

export async function LegalView({ slug }: { slug: LegalSlug }) {
  const page = await getLegalPage(slug, sanityLegalSource);
  return (
    <>
      <Header />
      <main id="main">
        <LegalArticle page={page} />
      </main>
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
