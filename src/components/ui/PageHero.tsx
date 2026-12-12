import Link from "next/link";
import { Container } from "./Section";
import { cn } from "@/lib/utils";

export interface Crumb {
  href?: string;
  label: string;
}

/** Inner-page header: breadcrumb, title, a short lede and headline numbers. */
export function PageHero({
  crumbs,
  code,
  eyebrow,
  title,
  description,
  stats,
  children,
  className,
  aside,
}: {
  crumbs: Crumb[];
  code?: string;
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  stats?: { label: string; value: React.ReactNode }[];
  children?: React.ReactNode;
  accent?: string;
  className?: string;
  aside?: React.ReactNode;
}) {
  return (
    <header className={cn("relative", className)}>
      <Container className="pb-10 pt-10 sm:pb-12 sm:pt-14">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-base font-bold text-white">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-smoke">—</span>}
                {c.href ? (
                  <Link href={c.href} className="hover:text-signal">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            {(code || eyebrow) && (
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                {code && <span className="rounded-full bg-volt px-2.5 py-0.5 font-medium text-white">{code}</span>}
                {eyebrow && <span className="font-medium text-ash">{eyebrow}</span>}
              </div>
            )}
            <h1 className="display-xl text-white">{title}</h1>
            {description && <div className="mt-4 max-w-2xl text-base leading-relaxed text-ash sm:text-lg">{description}</div>}
            {children}
          </div>
          {aside}
          {stats && stats.length > 0 && !aside && (
            <dl className="flex gap-8 sm:gap-12">
              {stats.map((s) => (
                <div key={s.label}>
                  <dd className="text-4xl font-bold tracking-[-0.05em] tabular-nums text-white sm:text-5xl">{s.value}</dd>
                  <dt className="mt-1 text-sm font-medium text-smoke">{s.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Container>
    </header>
  );
}
