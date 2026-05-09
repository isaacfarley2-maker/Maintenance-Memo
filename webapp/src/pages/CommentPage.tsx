import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { commentsApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const AREA_OPTIONS = [
  "Daily Setup", "Greens", "Tees/Approaches", "Fairways/Rough",
  "Bunkers", "Irrigation", "Shop/Equipment", "Projects/Admin/Safety", "General",
];

const QUICK_NAMES = ["Paul", "Tom"];

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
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

export default function CommentPage() {
  const { memoId } = useParams<{ memoId: string }>();
  const [author, setAuthor] = useState("");
  const [customAuthor, setCustomAuthor] = useState("");
  const [area, setArea] = useState("");
  const [body, setBody] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { data: snapshot, isLoading, isError } = useQuery({
    queryKey: ["public-memo", memoId],
    queryFn: () => commentsApi.getSnapshot(memoId ?? ""),
    enabled: Boolean(memoId),
  });

  const mutation = useMutation({
    mutationFn: () =>
      commentsApi.submitComment(memoId ?? "", {
        author: author === "__custom" ? customAuthor.trim() : author,
        area,
        body: body.trim(),
      }),
    onSuccess: () => setSubmitted(true),
  });

  const effectiveAuthor = author === "__custom" ? customAuthor : author;
  const canSubmit = effectiveAuthor.trim().length > 0 && body.trim().length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground px-4 py-4">
        <div className="max-w-lg mx-auto">
          <p className="text-xs font-medium opacity-70 uppercase tracking-widest mb-0.5">
            Bloomingdale Golf Club
          </p>
          <h1 className="text-lg font-bold">Reply to Daily Memo</h1>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Memo snapshot */}
        {isLoading ? (
          <div className="bg-card rounded border border-border p-4 animate-pulse h-20" />
        ) : isError || !snapshot ? (
          <div className="bg-card rounded border border-border p-4 text-sm text-muted-foreground">
            Memo not found or link expired.
          </div>
        ) : (
          <div className="bg-card rounded border border-border p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
              Memo
            </p>
            <p className="font-semibold text-sm text-foreground">{formatDate(snapshot.date)}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={cn("w-2 h-2 rounded-full flex-shrink-0", courseStatusDot(snapshot.courseStatus))} />
              <span className="text-xs text-muted-foreground">{snapshot.courseStatus}</span>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs text-muted-foreground">{snapshot.dayType}</span>
            </div>
            {snapshot.overallUpdate ? (
              <p className="text-sm text-foreground mt-2 border-t border-border pt-2">{snapshot.overallUpdate}</p>
            ) : null}
          </div>
        )}

        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded p-6 text-center">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-700">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="font-semibold text-green-900 text-sm">Comment sent</p>
            <p className="text-xs text-green-700 mt-1">Your reply has been saved to this memo.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Who's replying */}
            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground font-semibold block mb-2">
                Your name
              </label>
              <div className="flex gap-2 flex-wrap">
                {QUICK_NAMES.map((name) => (
                  <button
                    key={name}
                    onClick={() => setAuthor(name)}
                    className={cn(
                      "min-h-[44px] px-5 rounded border font-semibold text-sm transition-colors",
                      author === name
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border hover:border-primary/50"
                    )}
                  >
                    {name}
                  </button>
                ))}
                <button
                  onClick={() => setAuthor("__custom")}
                  className={cn(
                    "min-h-[44px] px-5 rounded border font-semibold text-sm transition-colors",
                    author === "__custom"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:border-primary/50"
                  )}
                >
                  Other…
                </button>
              </div>
              {author === "__custom" ? (
                <input
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder="Your name"
                  className="mt-2 w-full min-h-[44px] px-3 rounded border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              ) : null}
            </div>

            {/* Area (optional) */}
            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground font-semibold block mb-2">
                Area (optional)
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">— General comment —</option>
                {AREA_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            {/* Comment */}
            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground font-semibold block mb-2">
                Comment
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Your feedback or instructions..."
                rows={5}
                className="w-full px-3 py-3 rounded border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </div>

            {/* Submit */}
            <button
              onClick={() => mutation.mutate()}
              disabled={!canSubmit || mutation.isPending || !snapshot}
              className="w-full min-h-[52px] bg-primary text-primary-foreground rounded font-semibold text-sm hover:opacity-90 active:opacity-80 transition-opacity disabled:opacity-50"
            >
              {mutation.isPending ? "Sending…" : "Send Reply"}
            </button>
            {mutation.isError ? (
              <p className="text-xs text-destructive text-center">Failed to send. Please try again.</p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
