import { ShieldCheck, ShieldAlert, ShieldQuestion, Box, ImageIcon } from "lucide-react";
import type { EntityType, OperationalStatus, VerificationStatus } from "@/lib/data/types";
import { ENTITY_LABELS, ENTITY_SHORT, STATUS_LABELS, VERIFICATION_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Small rounded badge. Solid tones read on both light wells and black. */
export function Chip({ children, className, tone = "default" }: { children: React.ReactNode; className?: string; tone?: "default" | "signal" | "light" | "amber" | "alert" | "steel" }) {
  const tones = {
    default: "bg-white/10 text-ash [.surface-light_&]:bg-black/[0.08] [.surface-light_&]:text-ink",
    signal: "bg-signal text-black",
    light: "bg-white text-black [.surface-light_&]:bg-ink [.surface-light_&]:text-white",
    amber: "bg-amber text-black",
    alert: "bg-alert text-black",
    steel: "bg-volt text-white",
  } as const;
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none", tones[tone], className)}>{children}</span>;
}

export function VerificationBadge({ status, className, compact = false }: { status: VerificationStatus; className?: string; compact?: boolean }) {
  const map = {
    verified: { Icon: ShieldCheck, tone: "light" as const },
    partial: { Icon: ShieldAlert, tone: "amber" as const },
    "needs-verification": { Icon: ShieldQuestion, tone: "default" as const },
  }[status];
  return (
    <Chip tone={map.tone} className={className}>
      <map.Icon className="size-3.5" aria-hidden />
      {compact ? (status === "verified" ? "Verified" : status === "partial" ? "Partial" : "Unverified") : VERIFICATION_LABELS[status]}
    </Chip>
  );
}

export function StatusBadge({ status, className }: { status: OperationalStatus | null; className?: string }) {
  if (!status) return <Chip className={className}>Status not documented</Chip>;
  const tone = status === "in-service" || status === "retired" || status === "cancelled" ? "default" : "steel";
  return (
    <Chip tone={tone} className={className}>
      <span className={cn("size-1.5 rounded-full", status === "in-service" ? "bg-[#2fd27a]" : "bg-current")} aria-hidden />
      {STATUS_LABELS[status]}
    </Chip>
  );
}

export function EntityBadge({ type, className, long = false }: { type: EntityType; className?: string; long?: boolean }) {
  return (
    <Chip tone={type === "weapon" ? "default" : "steel"} className={className}>
      {long ? ENTITY_LABELS[type] : ENTITY_SHORT[type]}
    </Chip>
  );
}

export function MediaBadge({ hasModel, className }: { hasModel: boolean; className?: string }) {
  return hasModel ? (
    <Chip tone="signal" className={className}>
      <Box className="size-3.5" aria-hidden /> 3D
    </Chip>
  ) : (
    <Chip className={className}>
      <ImageIcon className="size-3.5" aria-hidden /> Image
    </Chip>
  );
}
