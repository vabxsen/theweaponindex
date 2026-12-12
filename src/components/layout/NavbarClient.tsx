"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMotionValueEvent, useScroll } from "motion/react";
import { Dialog, NavigationMenu, VisuallyHidden } from "radix-ui";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useCompare } from "@/lib/compare-store";
import { openPalette } from "./CommandPalette";
import { cn } from "@/lib/utils";

type NavCategory = { id: string; slug: string; name: string; code: string; icon: string; accent: string; count: number };
export interface NavData {
  firearms: NavCategory[];
  missiles: NavCategory[];
  stats: { weapons: number; countries: number; firearms: number; missiles: number };
}

const MORE = [
  { href: "/compare", label: "Compare" },
  { href: "/about", label: "About" },
  { href: "/about#methodology", label: "Method" },
  { href: "/credits", label: "Credits" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const linkCls = (active: boolean) =>
  cn(
    "relative flex h-9 items-center gap-1 rounded-full px-3 text-[0.875rem] font-medium text-white transition-colors hover:bg-white/10",
    active && "after:absolute after:bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-signal",
  );

export function NavbarClient({ data }: { data: NavData }) {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const compare = useCompare();

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 40));

  const categoriesActive = ["/firearms", "/missiles", "/category"].some((p) => isActive(pathname, p));
  const moreActive = MORE.some((m) => isActive(pathname, m.href.split("#")[0]));
  const compareHref = compare.items.length ? `/compare?w=${compare.items.join(",")}` : "/compare";
  // Transparent only over the home page's sky; inner pages can open on light panels.
  const solid = scrolled || pathname !== "/";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-[var(--gutter)] pt-2.5">
      <div
        className={cn(
          "pointer-events-auto relative flex h-12 w-full max-w-[1040px] items-center justify-between gap-3 rounded-[0.75rem] pl-4 pr-1.5 transition-[background-color,box-shadow] duration-500",
          solid ? "bg-black/90 shadow-[0_10px_40px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl" : "bg-transparent",
        )}
      >
        <Link href="/" className="rounded-sm" aria-label="THE WEAPON INDEX — home">
          <Logo />
        </Link>

        <NavigationMenu.Root className="hidden lg:block" delayDuration={60}>
          <NavigationMenu.List className="flex items-center gap-0.5">
            <NavigationMenu.Item>
              <NavigationMenu.Link asChild active={isActive(pathname, "/explore")}>
                <Link href="/explore" className={linkCls(isActive(pathname, "/explore"))} aria-current={isActive(pathname, "/explore") ? "page" : undefined}>
                  Explore
                </Link>
              </NavigationMenu.Link>
            </NavigationMenu.Item>

            <NavigationMenu.Item className="relative">
              <NavigationMenu.Trigger className={cn(linkCls(categoriesActive), "group")}>
                Categories
                <ChevronDown className="size-3.5 transition-transform duration-300 group-data-[state=open]:rotate-180" aria-hidden />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="nav-drop absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
                <div className="flex gap-2">
                  <PillStack title="Firearms" href="/firearms" total={data.stats.firearms} items={data.firearms} />
                  <PillStack title="Missiles" href="/missiles" total={data.stats.missiles} items={data.missiles} />
                </div>
              </NavigationMenu.Content>
            </NavigationMenu.Item>

            {[
              { href: "/countries", label: "Countries" },
              { href: "/manufacturers", label: "Makers" },
            ].map((l) => (
              <NavigationMenu.Item key={l.href}>
                <NavigationMenu.Link asChild active={isActive(pathname, l.href)}>
                  <Link href={l.href} className={linkCls(isActive(pathname, l.href))} aria-current={isActive(pathname, l.href) ? "page" : undefined}>
                    {l.label}
                  </Link>
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            ))}

            <NavigationMenu.Item className="relative">
              <NavigationMenu.Trigger className={cn(linkCls(moreActive), "group")}>
                More
                <ChevronDown className="size-3.5 transition-transform duration-300 group-data-[state=open]:rotate-180" aria-hidden />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="nav-drop absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
                <ul className="flex w-48 flex-col gap-1.5">
                  {MORE.map((m) => (
                    <li key={m.href}>
                      <NavigationMenu.Link asChild>
                        <Link href={m.href} className="pill pill-glass h-10 w-full justify-between px-4 text-sm hover:bg-white/35">
                          {m.label} <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                      </NavigationMenu.Link>
                    </li>
                  ))}
                </ul>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          </NavigationMenu.List>
        </NavigationMenu.Root>

        <div className="flex items-center gap-1.5">
          <div className="pill pill-volt h-11 gap-0 p-0 lg:h-9">
            <button type="button" onClick={openPalette} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10 lg:h-9 lg:w-10" aria-label="Search the archive">
              <Search className="size-4" aria-hidden />
            </button>
            <Link
              href={compareHref}
              className="grid h-11 min-w-11 place-items-center rounded-full pr-1 hover:bg-black/10 lg:h-9 lg:min-w-10"
              aria-label={`Compare (${compare.items.length} selected)`}
            >
              <span className="grid size-6 place-items-center rounded-full border-[1.5px] border-black text-xs font-bold leading-none">{compare.items.length}</span>
            </Link>
          </div>
          <MobileNav data={data} open={mobileOpen} onOpenChange={setMobileOpen} pathname={pathname} compareCount={compare.items.length} compareHref={compareHref} />
        </div>
      </div>
    </header>
  );
}

function PillStack({ title, href, total, items }: { title: string; href: string; total: number; items: NavCategory[] }) {
  return (
    <ul className="flex w-60 flex-col gap-1.5">
      <li>
        <NavigationMenu.Link asChild>
          <Link href={href} className="pill pill-volt h-10 w-full justify-between px-4 text-sm font-semibold">
            {title} <span className="text-xs font-medium">{total} records →</span>
          </Link>
        </NavigationMenu.Link>
      </li>
      {items.map((c) => (
        <li key={c.id}>
          <NavigationMenu.Link asChild>
            <Link href={`/category/${c.slug}`} className="pill pill-glass h-10 w-full justify-between px-4 text-sm hover:bg-white/35">
              <span className="truncate">{c.name}</span>
              <span className="flex items-center gap-1.5 text-xs text-white/75">
                {c.count} <ArrowRight className="size-3.5" aria-hidden />
              </span>
            </Link>
          </NavigationMenu.Link>
        </li>
      ))}
    </ul>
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
    { href: "/explore", label: "Explore" },
    { href: "/firearms", label: "Firearms" },
    { href: "/missiles", label: "Missiles" },
    { href: "/countries", label: "Countries" },
    { href: "/manufacturers", label: "Makers" },
    { href: compareHref, label: `Compare (${compareCount})` },
    { href: "/about", label: "About" },
  ];
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger className="pill pill-glass h-11 px-4 text-sm lg:hidden" aria-label="Open menu">
        Menu
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-[60] bg-black/70 backdrop-blur-md" />
        <Dialog.Content data-lenis-prevent className="sheet-content fixed inset-0 z-[61] overflow-y-auto bg-black px-5 pb-12 pt-3">
          <VisuallyHidden.Root>
            <Dialog.Title>Site navigation</Dialog.Title>
            <Dialog.Description>Main pages and weapon categories.</Dialog.Description>
          </VisuallyHidden.Root>
          <div className="flex h-12 items-center justify-between">
            <Logo />
            <Dialog.Close className="pill pill-glass h-11 px-4 text-sm" aria-label="Close menu">
              Close <X className="size-4" aria-hidden />
            </Dialog.Close>
          </div>
          <nav className="mt-8" aria-label="Main">
            <ul className="space-y-1">
              {links.map((l) => {
                const active = l.href === "/" ? pathname === "/" : isActive(pathname, l.href.split("?")[0]);
                return (
                  <li key={l.label}>
                    <Link href={l.href} onClick={() => onOpenChange(false)} className={cn("block py-1.5 display-lg", active ? "text-signal" : "text-white")}>
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {[
              ["Firearms", data.firearms],
              ["Missiles", data.missiles],
            ].map(([title, items]) => (
              <div key={title as string}>
                <div className="text-sm font-bold text-white">{title as string}</div>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {(items as NavCategory[]).map((c) => (
                    <li key={c.id}>
                      <Link href={`/category/${c.slug}`} onClick={() => onOpenChange(false)} className="pill pill-glass h-11 px-4 text-sm">
                        {c.name} <span className="text-white/70">{c.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
