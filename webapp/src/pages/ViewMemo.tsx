import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { memosApi, commentsApi, type MemoResponse, type AreaWork, type CommentResponse } from "@/lib/api";
import { generateMemoPDF, memoFileName } from "@/lib/pdf";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function courseStatusColor(status: string): string {
  switch (status) {
    case "All systems normal":
      return "bg-emerald-50 text-emerald-900 border-emerald-300";
    case "Minor issue":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Major issue":
      return "bg-red-100 text-red-700 border-red-200";
    case "Closed":
      return "bg-gray-100 text-gray-700 border-gray-200";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function areaStatusColor(status: AreaWork["status"]): string {
  switch (status) {
    case "Complete":
      return "bg-emerald-50 text-emerald-900 border-emerald-300";
    case "Partial":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Skipped":
      return "bg-red-100 text-red-700 border-red-200";
    case "N/A":
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

interface AreaViewProps {
  name: string;
  area: AreaWork;
}

function AreaView({ name, area }: AreaViewProps) {
  if (area.status === "N/A") return null;

  return (
    <div className="border-b border-border px-4 py-4">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm text-foreground">{name}</span>
        <span
          className={cn(
            "text-xs font-medium px-2 py-0.5 rounded border",
            areaStatusColor(area.status)
          )}
        >
          {area.status}
        </span>
      </div>
      {area.skipReason ? (
        <p className="text-xs text-muted-foreground mb-1">Reason: {area.skipReason}</p>
      ) : null}
      {area.mainWork ? (
        <p className="text-sm text-foreground mb-1">
          <span className="text-muted-foreground text-xs">Main: </span>
          {area.mainWork}
        </p>
      ) : null}
      {area.otherWork && area.otherWork.length > 0 ? (
        <div className="flex flex-wrap gap-1 mt-1">
          {area.otherWork.map((w) => (
            <span
              key={w}
              className="text-xs bg-secondary text-foreground px-2 py-0.5 rounded border border-border"
            >
              {w}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface LabeledRowProps {
  label: string;
  value: string | number;
}

function LabeledRow({ label, value }: LabeledRowProps) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-border">
      <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold w-32 flex-shrink-0 pt-0.5">
        {label}
      </span>
      <span className="text-sm text-foreground flex-1">{value}</span>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-0">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="px-4 py-4 border-b border-border bg-card">
          <Skeleton className="h-4 w-32 mb-2" />
          <Skeleton className="h-4 w-56" />
        </div>
      ))}
    </div>
  );
}

function timeAgo(isoStr: string): string {
  const d = new Date(isoStr);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const AREA_LABELS: { key: keyof Pick<MemoResponse, "dailySetup" | "greens" | "teesApproaches" | "fairwaysRough" | "bunkers" | "irrigation" | "shopEquipment" | "projectsAdmin">; name: string }[] = [
  { key: "dailySetup", name: "Daily Setup" },
  { key: "greens", name: "Greens" },
  { key: "teesApproaches", name: "Tees / Approaches" },
  { key: "fairwaysRough", name: "Fairways / Rough" },
  { key: "bunkers", name: "Bunkers" },
  { key: "irrigation", name: "Irrigation" },
  { key: "shopEquipment", name: "Shop / Equipment" },
  { key: "projectsAdmin", name: "Projects / Admin / Safety" },
];

export default function ViewMemo() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { toast } = useToast();
  const [pdfState, setPdfState] = useState<"idle" | "generating" | "done" | "error">("idle");

  const { data: memo, isLoading, isError } = useQuery({
    queryKey: ["memo", id],
    queryFn: () => memosApi.get(id ?? ""),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => memosApi.delete(id ?? ""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memos"] });
      navigate("/");
    },
  });

  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["comments", id],
    queryFn: () => commentsApi.getForMemo(id ?? ""),
    enabled: Boolean(id),
  });

  const markReadMutation = useMutation({
    mutationFn: () => commentsApi.markAllRead(id ?? ""),
    onSuccess: () => {
      refetchComments();
      queryClient.invalidateQueries({ queryKey: ["inbox"] });
    },
  });

  useEffect(() => {
    if (memo?.pdfGeneratedAt) setPdfState("done");
  }, [memo?.pdfGeneratedAt]);

  async function handleGeneratePDF() {
    if (!memo) return;
    setPdfState("generating");
    try {
      const publicUrl = `${window.location.origin}/comment/${memo.id}`;
      const blob = await generateMemoPDF(memo, publicUrl);
      const fileName = memoFileName(memo.date);

      // Convert to base64 for cloud storage
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]); // strip data:application/pdf;base64,
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      // Store in cloud
      await memosApi.storePdf(memo.id, base64);
      setPdfState("done");

      // Share via Web Share API (iOS share sheet)
      const file = new File([blob], fileName, { type: "application/pdf" });
      if ((navigator as unknown as { canShare?: (data: object) => boolean }).canShare?.({ files: [file] })) {
        await navigator.share({
          title: `Bloomingdale Daily Memo — ${memo.date}`,
          text: `Reply with comments: ${publicUrl}`,
          files: [file],
        });
      } else {
        // Fallback: download
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        toast({ title: "PDF saved", description: "PDF downloaded to your device." });
      }
    } catch (err) {
      console.error("PDF error", err);
      setPdfState("error");
      toast({ title: "PDF failed", description: "Could not generate PDF. Try again.", variant: "destructive" });
    }
  }

  async function handleReshare() {
    if (!memo) return;
    setPdfState("generating");
    try {
      const publicUrl = `${window.location.origin}/comment/${memo.id}`;
      const blob = await generateMemoPDF(memo, publicUrl);
      const fileName = memoFileName(memo.date);
      const file = new File([blob], fileName, { type: "application/pdf" });
      if ((navigator as unknown as { canShare?: (data: object) => boolean }).canShare?.({ files: [file] })) {
        await navigator.share({ title: `Bloomingdale Daily Memo — ${memo.date}`, text: `Reply with comments: ${publicUrl}`, files: [file] });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      }
      setPdfState("done");
    } catch {
      setPdfState("done"); // Share cancelled is not an error
    }
  }

  const activeAreas = memo
    ? AREA_LABELS.filter(({ key }) => {
        const area = memo[key];
        return area && area.status && area.status !== "N/A";
      })
    : [];

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Sticky header */}
      <header className="sticky top-0 z-10 bg-primary text-primary-foreground px-4 py-4 flex items-center gap-3">
        <Link
          to="/"
          className="flex items-center justify-center w-10 h-10 rounded hover:bg-white/10 transition-colors -ml-1"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="text-lg font-bold tracking-tight flex-1">
          {memo ? formatDate(memo.date) : "Memo"}
        </h1>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger asChild>
            <button
              className="flex items-center justify-center w-10 h-10 rounded hover:bg-white/10 transition-colors text-white/70 hover:text-white"
              aria-label="Delete memo"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this memo?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the memo. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </header>

      <div className="max-w-lg mx-auto">
        {isLoading ? (
          <div className="bg-card">
            <LoadingSkeleton />
          </div>
        ) : isError || !memo ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-muted-foreground">Could not load memo.</p>
          </div>
        ) : (
          <>
            {/* Header badges */}
            <div className="bg-card border-b border-border px-4 py-4 flex flex-wrap gap-2">
              <span className="text-sm font-medium bg-secondary text-foreground px-3 py-1 rounded border border-border">
                {memo.dayType}
              </span>
              <span
                className={cn(
                  "text-sm font-medium px-3 py-1 rounded border",
                  courseStatusColor(memo.courseStatus)
                )}
              >
                {memo.courseStatus}
              </span>
            </div>

            {/* Quick flags */}
            {memo.quickFlags && memo.quickFlags.length > 0 ? (
              <div className="bg-card border-b border-border px-4 py-3">
                <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                  Quick Flags
                </p>
                <div className="flex flex-wrap gap-2">
                  {memo.quickFlags.map((flag) => (
                    <span
                      key={flag}
                      className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded font-medium"
                    >
                      {flag}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Snapshot fields */}
            <div className="px-4 py-2 bg-background border-b border-border">
              <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                Snapshot
              </span>
            </div>
            <div className="bg-card">
              <LabeledRow label="Crew" value={memo.crewCount} />
              {memo.overallUpdate ? <LabeledRow label="Update" value={memo.overallUpdate} /> : null}
              {memo.paulFollowUp ? <LabeledRow label="Paul Follow-Up" value={memo.paulFollowUp} /> : null}
              {memo.tomorrowCarryover ? <LabeledRow label="Tomorrow" value={memo.tomorrowCarryover} /> : null}
            </div>

            {/* Work areas */}
            {activeAreas.length > 0 ? (
              <>
                <div className="px-4 py-2 bg-background border-b border-border">
                  <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                    Work by Area
                  </span>
                </div>
                <div className="bg-card">
                  {activeAreas.map(({ key, name }) => (
                    <AreaView key={key} name={name} area={memo[key]} />
                  ))}
                </div>
              </>
            ) : null}

            {/* Paul note */}
            {memo.paulNote ? (
              <>
                <div className="px-4 py-2 bg-background border-b border-border">
                  <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                    What Paul Needs to Know
                  </span>
                </div>
                <div className="bg-card px-4 py-4 border-b border-border">
                  <p className="text-sm text-foreground whitespace-pre-wrap">{memo.paulNote}</p>
                </div>
              </>
            ) : null}

            {/* Comments section — only render after the query resolves */}
            {comments !== undefined ? (
              <>
                <div className="px-4 py-2 bg-background border-b border-border flex items-center justify-between">
                  <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                    {comments.length > 0 ? `Replies (${comments.length})` : "Replies"}
                  </span>
                  {comments.some((c: CommentResponse) => !c.isRead) ? (
                    <button
                      onClick={() => markReadMutation.mutate()}
                      className="text-xs text-primary font-medium hover:underline"
                    >
                      Mark all read
                    </button>
                  ) : null}
                </div>
                {comments.length === 0 ? (
                  <div className="bg-card px-4 py-4 border-b border-border">
                    <p className="text-sm text-muted-foreground">No replies yet. Generate a PDF to share the memo and invite a reply.</p>
                  </div>
                ) : (
                  <div className="bg-card">
                    {comments.map((comment: CommentResponse) => (
                      <div
                        key={comment.id}
                        className={cn(
                          "px-4 py-4 border-b border-border",
                          !comment.isRead ? "border-l-2 border-l-primary" : ""
                        )}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-foreground">
                              {comment.author || "Anonymous"}
                            </span>
                            {comment.area ? (
                              <span className="text-xs bg-secondary text-foreground px-2 py-0.5 rounded border border-border">
                                {comment.area}
                              </span>
                            ) : null}
                          </div>
                          <span className="text-xs text-muted-foreground">{timeAgo(comment.createdAt)}</span>
                        </div>
                        <p className="text-sm text-foreground whitespace-pre-wrap">{comment.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : null}

            {/* PDF Section */}
            <div className="px-4 py-4 border-t border-border bg-card">
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">
                PDF Export
              </p>
              {memo.pdfGeneratedAt && pdfState !== "generating" ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                    </svg>
                    PDF saved {new Date(memo.pdfGeneratedAt).toLocaleDateString()}
                  </div>
                  <button
                    onClick={handleReshare}
                    className="flex items-center justify-center gap-2 w-full min-h-[48px] bg-primary text-primary-foreground rounded font-semibold text-sm hover:opacity-90 active:opacity-80 transition-opacity"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </svg>
                    Re-share PDF
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleGeneratePDF}
                  disabled={pdfState === "generating"}
                  className="flex items-center justify-center gap-2 w-full min-h-[48px] bg-primary text-primary-foreground rounded font-semibold text-sm hover:opacity-90 active:opacity-80 transition-opacity disabled:opacity-60"
                >
                  {pdfState === "generating" ? (
                    <>
                      <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round" />
                      </svg>
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                        <line x1="12" y1="12" x2="12" y2="18" /><polyline points="9 15 12 18 15 15" />
                      </svg>
                      Generate & Share PDF
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
