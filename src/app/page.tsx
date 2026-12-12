import { getArchive } from "@/lib/data";
import { CategoryIndex, ComparePromo, CountryRow, FeaturedRecords, HomeHero } from "@/components/home/Sections";

export default async function HomePage() {
  const archive = await getArchive();
  return (
    <>
      <HomeHero archive={archive} />
      <FeaturedRecords archive={archive} />
      <CategoryIndex archive={archive} />
      <CountryRow archive={archive} />
      <ComparePromo archive={archive} />
    </>
  );
}
