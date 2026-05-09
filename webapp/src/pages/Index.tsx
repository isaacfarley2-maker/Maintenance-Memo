import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { memosApi, type MemoResponse } from "@/lib/api";
import { MemoCard } from "@/components/memo/MemoCard";
import { Skeleton } from "@/components/ui/skeleton";

function LoadingSkeleton() {
  return (
    <div className="space-y-0">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-card border-b border-border px-4 py-4 min-h-[72px]">
          <div className="flex items-center gap-2 mb-2">
            <Skeleton className="w-2 h-2 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
        <svg
          className="text-muted-foreground"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      </div>
      <p className="text-sm font-medium text-foreground mb-1">No memos yet</p>
      <p className="text-xs text-muted-foreground">Tap "+ New Memo" to create your first daily work memo.</p>
    </div>
  );
}

export default function Index() {
  const { data: memos, isLoading, isError, isFetching } = useQuery({
    queryKey: ["memos"],
    queryFn: () => memosApi.list(),
  });

  // Guard against undefined — only treat as empty when query succeeds with []
  const sorted = Array.isArray(memos)
    ? [...memos].sort(
        (a: MemoResponse, b: MemoResponse) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    : null;

  return (
    <div className="bg-background">
      <div className="max-w-lg mx-auto">
        {/* New Memo button */}
        <div className="px-4 py-3 border-b border-border bg-card">
          <Link
            to="/new"
            className="flex items-center justify-center w-full min-h-[56px] bg-primary text-primary-foreground rounded font-semibold text-sm hover:opacity-90 active:opacity-80 transition-opacity gap-2"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Memo
          </Link>
        </div>

        {/* Section label */}
        {(sorted && sorted.length > 0) ? (
          <div className="px-4 py-2 bg-background border-b border-border flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              Recent Memos
            </span>
            {isFetching && !isLoading ? (
              <span className="text-xs text-muted-foreground opacity-60">Refreshing…</span>
            ) : null}
          </div>
        ) : null}

        {/* Content */}
        <div className="bg-card">
          {isLoading ? (
            <LoadingSkeleton />
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <p className="text-sm font-medium text-foreground mb-1">Could not load memos</p>
              <p className="text-xs text-muted-foreground">Check your connection and try again.</p>
            </div>
          ) : sorted === null ? (
            <LoadingSkeleton />
          ) : sorted.length === 0 ? (
            <EmptyState />
          ) : (
            <div>
              {sorted.map((memo: MemoResponse) => (
                <MemoCard key={memo.id} memo={memo} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
