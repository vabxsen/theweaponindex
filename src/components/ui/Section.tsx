import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-10", className)}>{children}</div>;
}

export function Eyebrow({ code, children, className }: { code?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-sm font-semibold text-white", className)}>
      {code && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-smoke">{code}</span>}
      <span>{children}</span>
    </div>
  );
}

export function SectionHeading({
  code,
  eyebrow,
  title,
  description,
  action,
  className,
  as: As = "h2",
}: {
  code?: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: { href: string; label: string };
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        <Eyebrow code={code}>{eyebrow}</Eyebrow>
        <As className="mt-3 display-lg text-white">{title}</As>
        {description && <p className="mt-4 max-w-2xl text-base leading-relaxed text-ash sm:text-lg">{description}</p>}
      </div>
      {action && (
        <LinkButton href={action.href} variant="ghost" className="self-start md:self-auto">
          {action.label}
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      )}
    </div>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "subtle";
  className?: string;
}) {
  const styles = {
    primary: "pill-volt",
    ghost: "pill-glass hover:bg-white/30",
    subtle: "text-ash hover:text-white",
  } as const;
  return (
    <Link href={href} className={cn("group pill h-11 justify-center px-5 text-sm", styles[variant], className)}>
      {children}
    </Link>
  );
}
