// Decision 018: where a tool stands. Shadow AI ("In use, not approved") gets the warning style.
import { STATUS_LABELS, type ToolStatus } from "@/lib/tools";

const STYLE: Record<ToolStatus, string> = {
  approved: "tag-neutral",
  in_use_unapproved: "tag-warning",
  requested: "tag-neutral border-dashed",
};

export function StatusTag({ status }: { status: ToolStatus }) {
  return <span className={`${STYLE[status]} whitespace-nowrap`}>{STATUS_LABELS[status]}</span>;
}
