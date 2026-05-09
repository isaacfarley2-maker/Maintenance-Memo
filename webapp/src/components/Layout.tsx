import { Outlet, Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { commentsApi } from "@/lib/api";
import { cn } from "@/lib/utils";

function todayFormatted(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
}

export default function Layout() {
  const location = useLocation();
  const isInbox = location.pathname === "/inbox";

  const { data: inbox } = useQuery({
    queryKey: ["inbox"],
    queryFn: () => commentsApi.getInbox(),
    refetchInterval: 30000,
  });
  const unreadCount = inbox?.length ?? 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Shared header */}
      <header className="sticky top-0 z-10 bg-primary text-primary-foreground px-4 pt-4 pb-4">
        <div className="max-w-lg mx-auto">
          <p className="text-xs font-medium opacity-70 uppercase tracking-widest mb-0.5">
            Golf Course Superintendent
          </p>
          <h1 className="text-xl font-bold tracking-tight">Course Memo</h1>
          {!isInbox ? (
            <p className="text-xs opacity-60 mt-0.5">{todayFormatted()}</p>
          ) : (
            <p className="text-xs opacity-60 mt-0.5">Replies from Paul &amp; Tom</p>
          )}
        </div>
      </header>

      {/* Page content */}
      <div className="flex-1 pb-16">
        <Outlet />
      </div>

      {/* Bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 bg-card border-t border-border">
        <div className="max-w-lg mx-auto flex">
          <Link
            to="/"
            className={cn(
              "flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 min-h-[56px] transition-colors",
              !isInbox ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={!isInbox ? 2.5 : 1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span className="text-[10px] font-semibold uppercase tracking-wider">Memos</span>
          </Link>

          <Link
            to="/inbox"
            className={cn(
              "flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 min-h-[56px] transition-colors relative",
              isInbox ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div className="relative">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={isInbox ? 2.5 : 1.75} strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.69a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 3h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 10.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 17v-.08z" />
              </svg>
              {unreadCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-0.5">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider">Inbox</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
