import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Marquee } from "@/components/ui/Marquee";

export default function NotFound() {
  return (
    <section className="pt-[calc(var(--nav-h)+0.5rem)]">
      <Marquee className="text-white">Not found –</Marquee>
      <div className="stage stage-sky mx-[var(--gutter)] mt-6 grid min-h-[56svh] place-items-center px-6 py-16 text-center">
        <div>
          <p className="text-sm font-semibold text-white/85">Error 404</p>
          <h1 className="mt-3 display-xl text-white">Nothing indexed here</h1>
          <p className="mx-auto mt-4 max-w-md text-base text-white/85">The page you requested is not in the archive. It may have moved, or the record may not have been added yet.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <Link href="/explore" className="pill pill-volt h-12 px-6 text-sm">
              Search the archive <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/" className="pill pill-dark h-12 px-6 text-sm">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
