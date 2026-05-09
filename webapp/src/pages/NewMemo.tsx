import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memosApi, type AreaWork } from "@/lib/api";
import { SnapshotSection } from "@/components/memo/SnapshotSection";
import { AreaCard } from "@/components/memo/AreaCard";
import { PaulSection } from "@/components/memo/PaulSection";

function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DEFAULT_AREA: AreaWork = {
  status: "N/A",
  mainWork: "",
  otherWork: [],
  skipReason: "",
};

interface SnapshotState {
  date: string;
  dayType: string;
  crewCount: number;
  courseStatus: string;
  overallUpdate: string;
  quickFlags: string[];
  paulFollowUp: string;
  tomorrowCarryover: string;
}

interface AreasState {
  dailySetup: AreaWork;
  greens: AreaWork;
  teesApproaches: AreaWork;
  fairwaysRough: AreaWork;
  bunkers: AreaWork;
  irrigation: AreaWork;
  shopEquipment: AreaWork;
  projectsAdmin: AreaWork;
}

const DRAFT_KEY = "newMemo_draft";

function loadDraft(): { snapshot: SnapshotState; areas: AreasState; paulNote: string } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveDraft(snapshot: SnapshotState, areas: AreasState, paulNote: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ snapshot, areas, paulNote }));
  } catch (_e) {
    // storage quota exceeded — silently ignore
  }
}

function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}

const AREA_LABELS: { key: keyof AreasState; name: string }[] = [
  { key: "dailySetup", name: "Daily Setup" },
  { key: "greens", name: "Greens" },
  { key: "teesApproaches", name: "Tees / Approaches" },
  { key: "fairwaysRough", name: "Fairways / Rough" },
  { key: "bunkers", name: "Bunkers" },
  { key: "irrigation", name: "Irrigation" },
  { key: "shopEquipment", name: "Shop / Equipment" },
  { key: "projectsAdmin", name: "Projects / Admin / Safety" },
];

export default function NewMemo() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const draft = loadDraft();

  const [snapshot, setSnapshot] = useState<SnapshotState>(draft?.snapshot ?? {
    date: todayISO(),
    dayType: "Mow day",
    crewCount: 0,
    courseStatus: "All systems normal",
    overallUpdate: "",
    quickFlags: [],
    paulFollowUp: "",
    tomorrowCarryover: "",
  });

  const [areas, setAreas] = useState<AreasState>(draft?.areas ?? {
    dailySetup: { ...DEFAULT_AREA },
    greens: { ...DEFAULT_AREA },
    teesApproaches: { ...DEFAULT_AREA },
    fairwaysRough: { ...DEFAULT_AREA },
    bunkers: { ...DEFAULT_AREA },
    irrigation: { ...DEFAULT_AREA },
    shopEquipment: { ...DEFAULT_AREA },
    projectsAdmin: { ...DEFAULT_AREA },
  });

  const [paulNote, setPaulNote] = useState(draft?.paulNote ?? "");

  useEffect(() => {
    saveDraft(snapshot, areas, paulNote);
  }, [snapshot, areas, paulNote]);

  const mutation = useMutation({
    mutationFn: (data: unknown) => memosApi.create(data),
    onSuccess: () => {
      clearDraft();
      queryClient.invalidateQueries({ queryKey: ["memos"] });
      navigate("/");
    },
  });

  function handleSnapshotChange(
    field: keyof SnapshotState,
    value: string | number | string[]
  ) {
    setSnapshot((prev) => ({ ...prev, [field]: value }));
  }

  function handleAreaChange(key: keyof AreasState, value: AreaWork) {
    setAreas((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      ...snapshot,
      ...areas,
      paulNote,
    });
  }

  return (
    <div className="min-h-screen bg-background pb-24">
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
        <h1 className="text-lg font-bold tracking-tight flex-1">New Memo</h1>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="max-w-lg mx-auto">

          {/* SNAPSHOT section */}
          <div className="px-4 py-2 bg-background border-b border-border mt-0">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              Snapshot
            </span>
          </div>
          <div className="bg-card px-4 py-5 border-b border-border">
            <SnapshotSection data={snapshot} onChange={handleSnapshotChange} />
          </div>

          {/* WORK BY AREA section */}
          <div className="px-4 py-2 bg-background border-b border-border">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              Work by Area
            </span>
          </div>
          <div>
            {AREA_LABELS.map(({ key, name }) => (
              <AreaCard
                key={key}
                areaKey={key}
                areaName={name}
                value={areas[key]}
                onChange={(v) => handleAreaChange(key, v)}
              />
            ))}
          </div>

          {/* WHAT PAUL NEEDS TO KNOW section */}
          <div className="px-4 py-2 bg-background border-b border-border">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              What Paul Needs to Know
            </span>
          </div>
          <div className="bg-card px-4 py-5 border-b border-border">
            <PaulSection value={paulNote} onChange={setPaulNote} />
          </div>

        </div>

        {/* Sticky save button */}
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-3 z-10">
          <div className="max-w-lg mx-auto">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full min-h-[56px] bg-primary text-primary-foreground rounded font-semibold text-sm hover:opacity-90 active:opacity-80 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {mutation.isPending ? (
                <>
                  <svg
                    className="animate-spin"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" opacity="0.25" />
                    <path d="M21 12a9 9 0 0 1-9 9" />
                  </svg>
                  Saving...
                </>
              ) : (
                "Save Memo"
              )}
            </button>
            {mutation.isError ? (
              <p className="mt-2 text-xs text-destructive text-center">
                Failed to save. Please try again.
              </p>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
