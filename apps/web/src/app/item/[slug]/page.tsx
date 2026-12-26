import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { getResolvedCatalog, getResolvedProductBySlug } from '@/data/asset-manifest';
import { ProductExperience } from '@/features/products/ProductExperience';

interface ItemPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getResolvedCatalog().map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getResolvedProductBySlug(slug);
  if (!product) {
    return { title: 'Item Not Found' };
  }
  return {
    title: `${product.name} — 3D & AR Preview`,
    description: product.description,
  };
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { slug } = await params;
  const product = getResolvedProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-[#050507] text-[#FAF9F6]">
      <SiteHeader backHref="/menu" backLabel="Menu" showMenuLink />
      <main>
        <ProductExperience product={product} />
      </main>
    </div>
  );
}
