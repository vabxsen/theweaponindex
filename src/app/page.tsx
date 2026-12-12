import { getArchive } from "@/lib/data";
import { ExplorePanel, FeatureBento, FirearmSpotlight, HomeHero, MissileSpotlight, StatementBand } from "@/components/home/Sections";

export default async function HomePage() {
  const archive = await getArchive();
  return (
    <>
      <HomeHero archive={archive} />
      <StatementBand>Facts, not fiction –</StatementBand>
      <FirearmSpotlight archive={archive} />
      <MissileSpotlight archive={archive} />
      <FeatureBento archive={archive} />
      <StatementBand>
        Explore all<span className="align-super text-[0.5em]">©</span> –
      </StatementBand>
      <ExplorePanel archive={archive} />
    </>
  );
}
