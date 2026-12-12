import { cn } from "@/lib/utils";

/**
 * Large statement whose words brighten one by one as it scrolls through the
 * viewport (CSS scroll-driven animation; static where unsupported or with
 * reduced motion).
 */
export function ScrollWords({ text, as: Tag = "p", className }: { text: string; as?: "p" | "h2"; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag className={cn("scroll-words", className)}>
      {words.map((w, i) => (
        <span key={i}>
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
