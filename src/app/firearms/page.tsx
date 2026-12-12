import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import { DomainLanding } from "@/components/explore/DomainLanding";

export const metadata: Metadata = {
  title: "Firearms",
  description: "Handguns, submachine guns, assault and battle rifles, sniper rifles, shotguns and machine guns: sourced records of their origins, makers and history.",
};

export default async function FirearmsPage() {
  const archive = await getArchive();
  return (
    <DomainLanding
      archive={archive}
      domain="firearms"
      code="DOM-FA"
      title="Firearms"
      description="Seven categories of small arms, from service pistols to general-purpose machine guns. Each record covers origin, manufacturer, development period and historical context, with no performance or operational data."
    />
  );
}
