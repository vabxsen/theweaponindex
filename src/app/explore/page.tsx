import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import { Explore } from "@/components/explore/Explore";
import { exploreProps } from "@/components/explore/explore-data";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Explore the archive",
  description: "Search, filter and sort every firearm and missile record in THE WEAPON INDEX by category, country, manufacturer, era, status and verification.",
};

export default async function ExplorePage() {
  const archive = await getArchive();
  const s = archive.stats();
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Explore" }]}
        eyebrow="Full archive"
        title="Explore the archive"
        marquee="Explore all"
        description="Search by name, alias, manufacturer or country. Spellings like “ak47”, “m4a1” or “skorpion” work too. Combine filters to narrow the index; the URL updates so you can share any view."
        stats={[
          { label: "Records", value: s.weapons },
          { label: "Countries", value: s.countries },
          { label: "Makers", value: s.manufacturers },
        ]}
      />
      <Container className="pb-10">
        <Explore {...exploreProps(archive)} />
      </Container>
    </>
  );
}
