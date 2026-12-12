import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";
import { CompareClient } from "@/components/compare/CompareClient";

export const metadata: Metadata = {
  title: "Compare",
  description: "Compare two to four weapons side by side on publicly documented, non-operational characteristics: origin, manufacturer, classification, period, status and sources.",
};

// Suggested pairings are shown only when both records exist in the archive.
const SUGGESTIONS: [string, string][] = [
  ["ak-47", "m16"],
  ["glock-17", "beretta-92fs"],
  ["brahmos", "tomahawk"],
  ["s-400", "patriot"],
  ["hk416", "fn-scar-l"],
  ["meteor", "aim-120-amraam"],
];

export default async function ComparePage() {
  const archive = await getArchive();
  const weapons = archive.summaries();
  const categories = archive.categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, shortName: c.shortName, code: c.code, accent: c.accent, icon: c.icon }));
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Compare" }]}
        eyebrow="Side by side"
        title="Compare records"
        marquee="Side by side"
        description="Compare up to four records on documented, non-operational facts. Rows where the records differ are highlighted. Missing values are shown as “Not documented” and contested values are flagged “Disputed”, never filled in."
      />
      <Container className="pb-10">
        <CompareClient weapons={weapons} categories={categories} suggestions={SUGGESTIONS} />
      </Container>
    </>
  );
}
