// One risk badge for the whole app (assessment panel and register), so levels look the same everywhere.
// Fill and border use the risk color; text uses a shade that passes WCAG AA on the tinted fill.
import type { RiskLevel } from "@/lib/risk-rules";

const COLORS: Record<RiskLevel, { badge: string; dot: string }> = {
  High: { badge: "border-risk-high/60 bg-risk-high/10 text-risk-high", dot: "bg-risk-high" },
  Medium: { badge: "border-risk-medium/60 bg-risk-medium/10 text-risk-medium-ink", dot: "bg-risk-medium" },
  Low: { badge: "border-risk-low/60 bg-risk-low/10 text-risk-low", dot: "bg-risk-low" },
};

const SIZES = {
  md: "h-8 gap-2 px-3 text-sm", // assessment panel
  sm: "h-6 gap-1.5 px-2 text-xs", // register rows
};

export function RiskBadge({ level, size = "md" }: { level: RiskLevel; size?: keyof typeof SIZES }) {
  const c = COLORS[level];
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-sm border font-mono font-medium tracking-label uppercase ${SIZES[size]} ${c.badge}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {level} risk
    </span>
  );
}
