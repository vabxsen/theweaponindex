import { getArchive } from "@/lib/data";
import { NavbarClient, type NavData } from "./NavbarClient";

export async function Navbar() {
  const archive = await getArchive();
  const stats = archive.stats();
  const toItem = (c: (typeof archive.categories)[number]) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    code: c.code,
    icon: c.icon,
    accent: c.accent,
    count: archive.categoryCount(c.id),
  });
  const data: NavData = {
    firearms: archive.categoriesIn("firearms").map(toItem),
    missiles: archive.categoriesIn("missiles").map(toItem),
    stats: { weapons: stats.weapons, countries: stats.countries, firearms: stats.firearms, missiles: stats.missiles },
  };
  return <NavbarClient data={data} />;
}
