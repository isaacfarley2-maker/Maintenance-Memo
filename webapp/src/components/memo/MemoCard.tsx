import { useRef, useState, useEffect, useCallback } from "react";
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
    case "All systems normal": return "bg-emerald-800";
    case "Minor issue": return "bg-yellow-400";
    case "Major issue": return "bg-red-500";
    case "Closed": return "bg-gray-400";
    default: return "bg-gray-400";
  }
}

const DELETE_THRESHOLD = 120;

export function MemoCard({ memo }: MemoCardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cardRef = useRef<HTMLDivElement>(null);
  const [offsetX, setOffsetX] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const state = useRef({ startX: 0, startY: 0, tracking: false, wasSwipe: false });

  const doDelete = useCallback(async () => {
    setDeleting(true);
    try {
      await memosApi.delete(memo.id);
      queryClient.invalidateQueries({ queryKey: ["memos"] });
    } catch {
      setDeleting(false);
      setOffsetX(0);
    }
  }, [memo.id, queryClient]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    function onTouchStart(e: TouchEvent) {
      state.current = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        tracking: true,
        wasSwipe: false,
      };
    }

    function onTouchMove(e: TouchEvent) {
      if (!state.current.tracking) return;
      const dx = e.touches[0].clientX - state.current.startX;
      const dy = e.touches[0].clientY - state.current.startY;

      // Determine swipe direction on first significant move
      if (!state.current.wasSwipe && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;

      if (!state.current.wasSwipe) {
        if (Math.abs(dy) > Math.abs(dx)) {
          // Vertical — let scroll happen
          state.current.tracking = false;
          return;
        }
        state.current.wasSwipe = true;
      }

      if (dx > 0) {
        e.preventDefault(); // Block scroll for horizontal swipe
        setOffsetX(Math.min(dx, DELETE_THRESHOLD + 30));
      }
    }

    function onTouchEnd() {
      if (!state.current.tracking) return;
      state.current.tracking = false;
      setOffsetX((cur) => {
        if (cur >= DELETE_THRESHOLD) {
          doDelete();
          return cur;
        }
        return 0;
      });
    }

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [doDelete]);

  const flagCount = memo.quickFlags?.length ?? 0;

  if (deleting) return null;

  return (
    <div ref={cardRef} className="relative overflow-hidden border-b border-border select-none">
      {/* Red delete background */}
      <div
        className="absolute inset-y-0 left-0 flex items-center pl-5 bg-red-500 transition-none"
        style={{ width: `${Math.max(offsetX, 0)}px` }}
      >
        <Trash2 className="text-white" size={22} />
      </div>

      {/* Card */}
      <div
        className={cn(
          "relative w-full bg-card px-4 py-4 min-h-[72px] flex items-start justify-between gap-3 cursor-pointer active:bg-muted",
          offsetX === 0 ? "transition-transform duration-200" : "transition-none"
        )}
        style={{ transform: `translateX(${offsetX}px)` }}
        onClick={() => {
          if (!state.current.wasSwipe) navigate(`/memo/${memo.id}`);
        }}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={cn("inline-block w-2 h-2 rounded-full flex-shrink-0", courseStatusDot(memo.courseStatus))} />
            <span className="text-sm font-semibold text-foreground truncate">{formatDate(memo.date)}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground font-medium bg-secondary px-2 py-0.5 rounded">{memo.dayType}</span>
            <span className="text-xs text-muted-foreground">{memo.courseStatus}</span>
          </div>
          {memo.overallUpdate ? (
            <p className="mt-1 text-xs text-muted-foreground truncate">{memo.overallUpdate}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {flagCount > 0 ? (
            <span className="inline-flex items-center justify-center bg-primary text-primary-foreground text-xs font-semibold rounded-full w-5 h-5">{flagCount}</span>
          ) : null}
          <svg className="text-muted-foreground mt-auto" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
