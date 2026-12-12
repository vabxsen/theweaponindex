import Link from "next/link";
import { getArchive } from "@/lib/data";
import { Marquee } from "@/components/ui/Marquee";
import { FooterStickers } from "./FooterStickers";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/firearms", label: "Firearms" },
  { href: "/missiles", label: "Missiles" },
  { href: "/countries", label: "Countries" },
  { href: "/manufacturers", label: "Manufacturers" },
  { href: "/compare", label: "Compare" },
  { href: "/about", label: "About" },
  { href: "/about#methodology", label: "Verification method" },
  { href: "/about#sources", label: "Data sources" },
  { href: "/about#policy", label: "Content policy" },
  { href: "/credits", label: "Credits & licences" },
];

export async function Footer() {
  const archive = await getArchive();
  const stats = archive.stats();
  const lastChecked = archive.weapons
    .map((w) => w.verification.checked)
    .filter(Boolean)
    .sort()
    .at(-1);
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-24 overflow-hidden bg-black pt-16">
      <FooterStickers />
      <div className="border-t border-white/15" />
      <Marquee className="py-2 text-white" speed={40}>
        THE WEAPON INDEX – ©{year} –
      </Marquee>
      <nav aria-label="Footer" className="px-5">
        <ul className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-2 py-4">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex min-h-11 items-center text-xs font-semibold text-white underline decoration-white/30 underline-offset-4 hover:text-signal">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mx-auto max-w-3xl px-5 pb-10 text-center text-xs leading-relaxed text-smoke">
        <p>
          Educational reference only: {stats.weapons} publicly documented records, {stats.verified} fully verified. No construction, targeting or employment guidance. Not affiliated with any
          manufacturer, armed force or government. Images from Wikimedia Commons under their stated licences.
        </p>
        <p className="mt-3 tabular-nums">
          © {year} THE WEAPON INDEX{lastChecked ? ` · Data checked ${lastChecked}` : ""}
        </p>
      </div>
    </footer>
  );
}
