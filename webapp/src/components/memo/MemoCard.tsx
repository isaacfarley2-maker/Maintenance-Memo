import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { MemoResponse } from "@/lib/api";

interface MemoCardProps {
  memo: MemoResponse;
}

function formatDate(dateStr: string): string {
  // dateStr is YYYY-MM-DD
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function courseStatusDot(status: string): string {
  switch (status) {
    case "All systems normal":
      return "bg-emerald-800";
    case "Minor issue":
      return "bg-yellow-400";
    case "Major issue":
      return "bg-red-500";
    case "Closed":
      return "bg-gray-400";
    default:
      return "bg-gray-400";
  }
}

export function MemoCard({ memo }: MemoCardProps) {
  const navigate = useNavigate();
  const flagCount = memo.quickFlags?.length ?? 0;

  return (
    <button
      className="w-full text-left bg-card border-b border-border px-4 py-4 min-h-[72px] active:bg-muted transition-colors flex items-start justify-between gap-3"
      onClick={() => navigate(`/memo/${memo.id}`)}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={cn(
              "inline-block w-2 h-2 rounded-full flex-shrink-0",
              courseStatusDot(memo.courseStatus)
            )}
          />
          <span className="text-sm font-semibold text-foreground truncate">
            {formatDate(memo.date)}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium bg-secondary px-2 py-0.5 rounded">
            {memo.dayType}
          </span>
          <span className="text-xs text-muted-foreground">{memo.courseStatus}</span>
        </div>
        {memo.overallUpdate ? (
          <p className="mt-1 text-xs text-muted-foreground truncate">{memo.overallUpdate}</p>
        ) : null}
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {flagCount > 0 ? (
          <span className="inline-flex items-center justify-center bg-primary text-primary-foreground text-xs font-semibold rounded-full w-5 h-5">
            {flagCount}
          </span>
        ) : null}
        <svg
          className="text-muted-foreground mt-auto"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </button>
  );
}
