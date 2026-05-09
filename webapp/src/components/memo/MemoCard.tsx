import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { memosApi } from "@/lib/api";
import type { MemoResponse } from "@/lib/api";

interface MemoCardProps {
  memo: MemoResponse;
}

function formatDate(dateStr: string): string {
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

const SWIPE_THRESHOLD = 80;
const SWIPE_DELETE_THRESHOLD = 160;

export function MemoCard({ memo }: MemoCardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [offsetX, setOffsetX] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const isDragging = useRef(false);

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    isDragging.current = false;
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    if (dx > 8) isDragging.current = true;
    if (dx > 0) setOffsetX(Math.min(dx, SWIPE_DELETE_THRESHOLD + 20));
  }

  async function handleTouchEnd() {
    if (offsetX >= SWIPE_DELETE_THRESHOLD) {
      setDeleting(true);
      try {
        await memosApi.delete(memo.id);
        queryClient.invalidateQueries({ queryKey: ["memos"] });
      } catch {
        setDeleting(false);
        setOffsetX(0);
      }
    } else {
      setOffsetX(0);
    }
    touchStartX.current = null;
  }

  function handleClick() {
    if (!isDragging.current) navigate(`/memo/${memo.id}`);
  }

  const flagCount = memo.quickFlags?.length ?? 0;
  const revealProgress = Math.min(offsetX / SWIPE_THRESHOLD, 1);

  if (deleting) return null;

  return (
    <div className="relative overflow-hidden border-b border-border">
      {/* Red delete background */}
      <div
        className="absolute inset-y-0 left-0 flex items-center pl-5 bg-red-500"
        style={{ width: `${offsetX}px`, opacity: revealProgress }}
      >
        <Trash2 className="text-white" size={22} />
      </div>

      {/* Card */}
      <button
        className={cn(
          "relative w-full text-left bg-card px-4 py-4 min-h-[72px] active:bg-muted transition-colors flex items-start justify-between gap-3",
          offsetX > 0 ? "" : "transition-transform"
        )}
        style={{ transform: `translateX(${offsetX}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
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
    </div>
  );
}
