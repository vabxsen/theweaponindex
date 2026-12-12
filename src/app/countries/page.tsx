import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";
import { FilterableIndex, type IndexEntry } from "@/components/ui/FilterableIndex";
import { pickSubject } from "@/components/ui/StageSubject";

export const metadata: Metadata = {
  title: "Countries",
  description: "Firearms and missile systems in the archive grouped by country of origin, with computed record counts and defence-industry overviews.",
};

export default async function CountriesPage() {
  const archive = await getArchive();
  const rows = archive.representedCountries();
  const entries: IndexEntry[] = rows.map(({ country, count }) => {
    const ws = archive.weaponsByCountry(country.id);
    const firearms = ws.filter((w) => w.domain === "firearms").length;
    const rep = pickSubject(archive, ws, true);
    return {
      id: country.id,
      href: `/countries/${country.slug}`,
      name: country.name,
      keywords: `${country.iso2} ${country.region}`,
      group: country.region,
      flag: country.id,
      meta: `${country.region} · ${archive.manufacturersForCountry(country.id).filter((m) => m.countryId === country.id).length} manufacturers`,
      count,
      breakdown: { firearms, missiles: count - firearms },
      blurb: country.overview,
      image: rep ? (archive.imageFor(rep.id) ?? null) : null,
      icon: rep ? archive.category(rep.categoryId)?.icon : undefined,
    };
  });
  const regions = new Set(rows.map((r) => r.country.region)).size;

  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Countries" }]}
        eyebrow="Countries of origin"
        title="Countries"
        description="Records are listed under modern states. Where a weapon originated in a predecessor state, such as the Soviet Union or West Germany, the record notes it. Jointly developed weapons count towards every partner country."
        stats={[
          { label: "Countries", value: rows.length },
          { label: "Regions", value: regions },
          { label: "Records", value: archive.weapons.length },
        ]}
      />
      <Container className="pb-10">
        <FilterableIndex entries={entries} noun="country" placeholder="Search countries or regions…" groupLabel="region" />
      </Container>
    </>
  );
}
