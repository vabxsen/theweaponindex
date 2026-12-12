import type { Metadata } from "next";
import { getArchive } from "@/lib/data";
import type { EntityType } from "@/lib/data/types";
import { DomainLanding } from "@/components/explore/DomainLanding";
import { ENTITY_DESCRIPTIONS, ENTITY_LABELS } from "@/lib/format";
import { Reveal } from "@/components/fx/Reveal";

export const metadata: Metadata = {
  title: "Missile systems",
  description: "Ballistic, cruise, anti-tank, surface-to-air, air-to-air, anti-ship, air-to-surface, hypersonic and submarine-launched missiles, with families and complete systems kept distinct.",
};

export default async function MissilesPage() {
  const archive = await getArchive();
  const missiles = archive.weaponsInDomain("missiles");
  const types: EntityType[] = ["weapon", "family", "system", "variant"];
  const count = (t: EntityType) => missiles.filter((w) => w.entityType === t).length;

  return (
    <DomainLanding
      archive={archive}
      domain="missiles"
      code="DOM-MS"
      title="Missile Systems"
      description="Nine categories of guided missiles. A missile can belong to more than one, such as a cruise missile also catalogued as anti-ship, so category counts can add up to more than the total."
      intro={
        <Reveal>
          <h2 className="display-md text-white">Missile, family or system?</h2>
          <div className="mt-6 grid gap-[var(--gutter)] sm:grid-cols-2 lg:grid-cols-4">
            {types.map((t, i) => (
              <div key={t} className={i === 0 ? "rounded-md bg-signal p-6 text-ink" : "rounded-md bg-graphite p-6 text-white"}>
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold tracking-[-0.03em]">{ENTITY_LABELS[t]}</span>
                  <span className="text-4xl font-bold tracking-[-0.05em] tabular-nums">{count(t)}</span>
                </div>
                <p className={i === 0 ? "mt-4 text-sm leading-relaxed text-ink-soft" : "mt-4 text-sm leading-relaxed text-ash"}>{ENTITY_DESCRIPTIONS[t]}</p>
              </div>
            ))}
          </div>
        </Reveal>
      }
    />
  );
}
