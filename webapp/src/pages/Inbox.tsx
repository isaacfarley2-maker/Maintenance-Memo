import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { commentsApi, type InboxMemoResponse } from "@/lib/api";
import { cn } from "@/lib/utils";

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric",
  });
}

function courseStatusDot(status: string): string {
  switch (status) {
    case "All systems normal": return "bg-emerald-800";
    case "Minor issue": return "bg-yellow-500";
    case "Major issue": return "bg-red-500";
    default: return "bg-gray-400";
  }
}

function InboxCard({ memo }: { memo: InboxMemoResponse }) {
  return (
    <Link
      to={`/memo/${memo.id}`}
      className="flex items-center gap-3 px-4 py-4 bg-card border-b border-border hover:bg-muted/30 active:bg-muted/50 transition-colors"
    >
      <span className={cn("w-2.5 h-2.5 rounded-full flex-shrink-0", courseStatusDot(memo.courseStatus))} />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-foreground">{formatDate(memo.date)}</p>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">
          {memo.dayType}{memo.overallUpdate ? ` · ${memo.overallUpdate}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full min-w-[22px] text-center">
          {memo.unreadCount}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </Link>
  );
}

export default function Inbox() {
  const { data: inbox, isLoading } = useQuery({
    queryKey: ["inbox"],
    queryFn: () => commentsApi.getInbox(),
    refetchInterval: 30000,
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        {isLoading ? (
          <div className="space-y-0">
            {[1, 2].map((i) => (
              <div key={i} className="px-4 py-4 bg-card border-b border-border animate-pulse">
                <div className="h-4 w-36 bg-muted rounded mb-2" />
                <div className="h-3 w-48 bg-muted rounded" />
              </div>
            ))}
          </div>
        ) : !inbox || inbox.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.69a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 3h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 10.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 17v-.08z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-foreground mb-1">All caught up</p>
            <p className="text-xs text-muted-foreground">New replies will appear here.</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-2 bg-background border-b border-border">
              <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                {inbox.length} memo{inbox.length !== 1 ? "s" : ""} with new replies
              </span>
            </div>
            <div>
              {inbox.map((memo) => (
                <InboxCard key={memo.id} memo={memo} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
