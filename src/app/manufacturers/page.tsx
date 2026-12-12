import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";
import { FilterableIndex, type IndexEntry } from "@/components/ui/FilterableIndex";
import { pickSubject } from "@/components/ui/StageSubject";

export const metadata: Metadata = {
  title: "Manufacturers",
  description: "Designers, state arsenals and defence companies linked to records in the archive, with their countries and the weapons attributed to them.",
};

const TYPE_LABELS: Record<string, string> = {
  company: "Company",
  "state-enterprise": "State enterprise",
  "government-agency": "Government agency",
  "joint-venture": "Joint venture",
  consortium: "Consortium",
  arsenal: "Arsenal",
};

export default async function ManufacturersPage() {
  const archive = await getArchive();
  const rows = archive.representedManufacturers();
  const entries: IndexEntry[] = rows.map(({ manufacturer: m, count }) => {
    const country = archive.country(m.countryId);
    const ws = archive.weaponsByManufacturer(m.id);
    const firearms = ws.filter((w) => w.domain === "firearms").length;
    const rep = pickSubject(archive, ws, true);
    return {
      id: m.id,
      href: `/manufacturers/${m.slug}`,
      name: m.name,
      keywords: `${m.aliases.join(" ")} ${m.relatedOrganizations.join(" ")} ${country?.name ?? ""}`,
      group: country?.name ?? "Unknown",
      flag: m.countryId,
      meta: [country?.name, TYPE_LABELS[m.type], m.founded ? `Founded ${m.founded}` : null].filter(Boolean).join(" · "),
      count,
      breakdown: { firearms, missiles: count - firearms },
      blurb: m.overview,
      image: rep ? (archive.imageFor(rep.id) ?? null) : null,
      icon: rep ? archive.category(rep.categoryId)?.icon : undefined,
    };
  });
  const countries = new Set(rows.map((r) => r.manufacturer.countryId)).size;

  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Manufacturers" }]}
        eyebrow="Designers & producers"
        title="Manufacturers"
        description="A manufacturer is linked to a record only where the relationship is documented: designer, manufacturer, developer or licensed producer. Where attribution could not be confirmed, the record says so instead of guessing."
        stats={[
          { label: "Manufacturers", value: rows.length },
          { label: "Countries", value: countries },
          { label: "Records", value: archive.weapons.length },
        ]}
      />
      <Container className="pb-10">
        <FilterableIndex entries={entries} noun="manufacturer" placeholder="Search manufacturers, former names or countries…" groupLabel="country" />
      </Container>
    </>
  );
}
