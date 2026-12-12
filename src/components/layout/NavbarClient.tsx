"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog, NavigationMenu, VisuallyHidden } from "radix-ui";
import { ArrowRight, ChevronDown, Columns3, Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useCompare } from "@/lib/compare-store";
import { detectMac, useClientValue } from "@/lib/use-client-value";
import { openPalette } from "./CommandPalette";
import { cn } from "@/lib/utils";

type NavCategory = { id: string; slug: string; name: string; code: string; icon: string; accent: string; count: number };
export interface NavData {
  firearms: NavCategory[];
  missiles: NavCategory[];
  stats: { weapons: number; countries: number; firearms: number; missiles: number };
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Header link: white text, a neon bar on the header's bottom edge marks the current section. */
const linkCls = (active: boolean) =>
  cn(
    "relative flex h-10 items-center gap-1 rounded-full px-3 text-[0.9375rem] font-medium transition-colors hover:bg-white/[0.08]",
    active
      ? "text-white after:absolute after:inset-x-3 after:-bottom-3 after:h-0.5 after:rounded-full after:bg-signal"
      : "text-white/80 hover:text-white",
  );

export function NavbarClient({ data }: { data: NavData }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const compare = useCompare();
  const mac = useClientValue(detectMac, false);

  const compareHref = compare.items.length ? `/compare?w=${compare.items.join(",")}` : "/compare";
  const inCategory = (domain: "firearms" | "missiles") =>
    isActive(pathname, `/${domain}`) || data[domain].some((c) => pathname === `/category/${c.slug}`);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black">
      <div className="flex h-16 items-center gap-3 px-5 sm:px-8 lg:px-10">
        <Link href="/" className="shrink-0 rounded-sm" aria-label="THE WEAPON INDEX — home">
          <Logo />
        </Link>

        <NavigationMenu.Root className="ml-4 hidden lg:block xl:ml-8" delayDuration={80}>
          <NavigationMenu.List className="flex items-center gap-0.5">
            <NavItem href="/explore" label="Explore" pathname={pathname} />
            <DomainMenu label="Firearms" href="/firearms" total={data.stats.firearms} items={data.firearms} active={inCategory("firearms")} />
            <DomainMenu label="Missiles" href="/missiles" total={data.stats.missiles} items={data.missiles} active={inCategory("missiles")} />
            <NavItem href="/countries" label="Countries" pathname={pathname} />
            <NavItem href="/manufacturers" label="Manufacturers" pathname={pathname} />
          </NavigationMenu.List>
        </NavigationMenu.Root>

        <div className="ml-auto flex items-center gap-2">
          {/* Wide screens: a search field. Narrower: an icon button. Both open the command palette. */}
          <button
            type="button"
            onClick={openPalette}
            className="hidden h-10 w-60 items-center gap-2.5 rounded-full bg-[#1c1c1c] pl-4 pr-2 text-left text-sm text-ash ring-1 ring-white/15 transition-colors hover:bg-[#242424] hover:ring-white/30 xl:flex 2xl:w-72"
          >
            <Search className="size-4 shrink-0 text-white" aria-hidden />
            <span className="flex-1 truncate">Search {data.stats.weapons} weapons…</span>
            <kbd className="rounded-md bg-white/10 px-1.5 py-0.5 font-sans text-xs font-medium text-ash">{mac ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <button
            type="button"
            onClick={openPalette}
            className="pill pill-dark size-11 justify-center p-0 xl:hidden"
            aria-label="Search the archive"
          >
            <Search className="size-[18px]" aria-hidden />
          </button>

          <Link
            href={compareHref}
            className={cn("pill pill-dark hidden h-10 px-4 text-sm font-semibold lg:inline-flex", isActive(pathname, "/compare") && "ring-1 ring-signal")}
            aria-label={compare.items.length ? `Compare (${compare.items.length} selected)` : "Compare"}
            aria-current={isActive(pathname, "/compare") ? "page" : undefined}
          >
            <Columns3 className="size-4" aria-hidden />
            Compare
            {compare.items.length > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-signal px-1 text-xs font-bold tabular-nums leading-5 text-black">
                {compare.items.length}
              </span>
            )}
          </Link>

          <MobileNav data={data} open={mobileOpen} onOpenChange={setMobileOpen} pathname={pathname} compareCount={compare.items.length} compareHref={compareHref} />
        </div>
      </div>
    </header>
  );
}

function NavItem({ href, label, pathname }: { href: string; label: string; pathname: string }) {
  const active = isActive(pathname, href);
  return (
    <NavigationMenu.Item>
      <NavigationMenu.Link asChild active={active}>
        <Link href={href} className={linkCls(active)} aria-current={active ? "page" : undefined}>
          {label}
        </Link>
      </NavigationMenu.Link>
    </NavigationMenu.Item>
  );
}

/** A domain dropdown on a solid panel: "All firearms" first, then every category with its count. */
function DomainMenu({ label, href, total, items, active }: { label: string; href: string; total: number; items: NavCategory[]; active: boolean }) {
  return (
    <NavigationMenu.Item className="relative">
      <NavigationMenu.Trigger className={cn(linkCls(active), "group")}>
        {label}
        <ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
      </NavigationMenu.Trigger>
      <NavigationMenu.Content className="nav-drop absolute left-0 top-full z-50 pt-3">
        <div className="w-[23rem] rounded-2xl bg-[#141414] p-2 shadow-[0_24px_60px_-16px_rgb(0_0_0/0.9)] ring-1 ring-white/12">
          <NavigationMenu.Link asChild>
            <Link href={href} className="flex h-12 items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-3.5 text-[0.9375rem] font-semibold text-white hover:bg-white/[0.12]">
              All {label.toLowerCase()}
              <span className="flex items-center gap-1.5 text-sm font-medium text-ash">
                {total} records <ArrowRight className="size-4 text-signal" aria-hidden />
              </span>
            </Link>
          </NavigationMenu.Link>
          <ul className="mt-1.5">
            {items.map((c) => (
              <li key={c.id}>
                <NavigationMenu.Link asChild>
                  <Link href={`/category/${c.slug}`} className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-sm text-white/85 hover:bg-white/[0.08] hover:text-white">
                    <span>{c.name}</span>
                    <span className="tabular-nums text-ash">{c.count}</span>
                  </Link>
                </NavigationMenu.Link>
              </li>
            ))}
          </ul>
        </div>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  );
}

function MobileNav({
  data,
  open,
  onOpenChange,
  pathname,
  compareCount,
  compareHref,
}: {
  data: NavData;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  pathname: string;
  compareCount: number;
  compareHref: string;
}) {
  const links = [
    { href: "/", label: "Home" },
    { href: "/explore", label: "Explore all" },
    { href: "/firearms", label: "Firearms" },
    { href: "/missiles", label: "Missiles" },
    { href: "/countries", label: "Countries" },
    { href: "/manufacturers", label: "Manufacturers" },
    { href: compareHref, label: compareCount ? `Compare (${compareCount})` : "Compare" },
  ];
  const close = () => onOpenChange(false);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger className="pill pill-dark h-11 px-4 text-sm font-semibold lg:hidden" aria-label="Open menu">
        <Menu className="size-4" aria-hidden />
        Menu
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content data-lenis-prevent className="sheet-content fixed inset-0 z-[61] overflow-y-auto bg-black px-5 pb-12 sm:px-8">
          <VisuallyHidden.Root>
            <Dialog.Title>Site navigation</Dialog.Title>
            <Dialog.Description>Search, main pages and weapon categories.</Dialog.Description>
          </VisuallyHidden.Root>
          <div className="flex h-16 items-center justify-between border-b border-white/10">
            <Logo />
            <Dialog.Close className="pill pill-dark h-11 px-4 text-sm font-semibold" aria-label="Close menu">
              <X className="size-4" aria-hidden />
              Close
            </Dialog.Close>
          </div>

          <button
            type="button"
            onClick={() => {
              close();
              requestAnimationFrame(openPalette);
            }}
            className="mt-5 flex h-12 w-full items-center gap-3 rounded-full bg-[#1c1c1c] px-4 text-left text-[0.9375rem] text-ash ring-1 ring-white/15"
          >
            <Search className="size-5 text-white" aria-hidden />
            Search {data.stats.weapons} weapons…
          </button>

          <nav className="mt-4" aria-label="Main">
            <ul className="divide-y divide-white/10">
              {links.map((l) => {
                const active = l.href === "/" ? pathname === "/" : isActive(pathname, l.href.split("?")[0]);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={close}
                      className={cn("flex min-h-14 items-center justify-between text-2xl font-semibold tracking-[-0.02em]", active ? "text-signal" : "text-white")}
                      aria-current={active ? "page" : undefined}
                    >
                      {l.label}
                      <ArrowRight className="size-5 text-white/40" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {[
              ["Firearms", data.firearms],
              ["Missiles", data.missiles],
            ].map(([title, items]) => (
              <div key={title as string}>
                <div className="text-sm font-bold text-white">{title as string} by category</div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {(items as NavCategory[]).map((c) => (
                    <li key={c.id}>
                      <Link href={`/category/${c.slug}`} onClick={close} className="pill pill-dark h-11 px-4 text-sm">
                        {c.name} <span className="tabular-nums text-ash">{c.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <ul className="mt-10 flex flex-wrap gap-x-6 text-sm font-semibold text-white">
            {[
              { href: "/about", label: "About" },
              { href: "/about#methodology", label: "Method" },
              { href: "/credits", label: "Credits" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={close} className="inline-flex min-h-11 items-center underline decoration-white/30 underline-offset-4">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
