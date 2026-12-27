import type { Metadata } from "next";
import { notFound } from "next/navigation";
import YogherPageTemplate from "@/components/YogherPageTemplate";
import { yogherLandingPages, getYogherLandingPage } from "@/lib/landingPages";

const BASE_URL = "https://info.yogher.in";

export const dynamicParams = false;

export function generateStaticParams() {
  return yogherLandingPages.map((page) => ({ slug: page.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const page = getYogherLandingPage(params.slug);
  if (!page) return {};
  const url = `${BASE_URL}/${page.slug}/`;
  return {
    title: { absolute: page.metaTitle },
    description: page.metaDescription,
    keywords: null,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url,
      images: [`${BASE_URL}/brand/yogher-logo.png`],
    },
  };
}

export default function LandingPage({ params }: { params: { slug: string } }) {
  const page = getYogherLandingPage(params.slug);
  if (!page) notFound();
  return <YogherPageTemplate page={page} />;
}
