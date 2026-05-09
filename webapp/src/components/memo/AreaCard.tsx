import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AreaWork } from "@/lib/api";

export const AREA_OPTIONS: Record<string, string[]> = {
  dailySetup: [
    "Open course",
    "Set hole locations",
    "Prep equipment",
    "Set flag rotation",
    "Morning spray round",
    "Course walk",
  ],
  greens: [
    "Mow",
    "Roll",
    "Verticut",
    "Aerate",
    "Topdress",
    "Hand water",
    "Fertilize",
    "Spray fungicide",
    "Spray pesticide",
    "Edge",
    "Repair ballmarks",
    "Syringe",
  ],
  teesApproaches: [
    "Mow tees",
    "Mow approaches",
    "Edge tees",
    "Fertilize",
    "Spray",
    "Divot fill",
    "Renovate",
    "Topdress",
  ],
  fairwaysRough: [
    "Mow fairways",
    "Mow rough",
    "Fertilize",
    "Spray",
    "Verticut",
    "Overseed",
    "Topdress fairways",
  ],
  bunkers: [
    "Rake bunkers",
    "Edge bunkers",
    "Sand work",
    "Add sand",
    "Repair wash-outs",
    "Liner repair",
  ],
  irrigation: [
    "Morning check",
    "Repair heads",
    "Hand water",
    "System audit",
    "Repair main line",
    "Controller update",
    "Leak check",
  ],
  shopEquipment: [
    "Equipment maintenance",
    "Equipment repair",
    "Sharpen/grind reels",
    "Clean shop",
    "Safety check",
    "Fuel/oil check",
    "Parts order",
  ],
  projectsAdmin: [
    "Special project",
    "Safety meeting",
    "Training",
    "Chemical inventory",
    "Budget review",
    "Staff scheduling",
    "OSHA compliance",
    "Agronomic review",
  ],
};

const STATUSES: AreaWork["status"][] = ["Complete", "Partial", "Skipped", "N/A"];

function statusBadgeClass(status: AreaWork["status"]): string {
  switch (status) {
    case "Complete":
      return "bg-green-100 text-green-800 border-green-200";
    case "Partial":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Skipped":
      return "bg-red-100 text-red-700 border-red-200";
    case "N/A":
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function statusPillActive(status: AreaWork["status"], current: AreaWork["status"]): string {
  if (status !== current) return "bg-card text-foreground border-border hover:bg-secondary";
  switch (status) {
    case "Complete":
      return "bg-green-600 text-white border-green-600";
    case "Partial":
      return "bg-yellow-500 text-white border-yellow-500";
    case "Skipped":
      return "bg-red-600 text-white border-red-600";
    case "N/A":
    default:
      return "bg-gray-400 text-white border-gray-400";
  }
}

interface AreaCardProps {
  areaKey: string;
  areaName: string;
  value: AreaWork;
  onChange: (value: AreaWork) => void;
}

export function AreaCard({ areaKey, areaName, value, onChange }: AreaCardProps) {
  const [open, setOpen] = useState(false);
  const options = AREA_OPTIONS[areaKey] ?? [];

  function setStatus(status: AreaWork["status"]) {
    onChange({ ...value, status });
  }

  function setMainWork(main: string) {
    onChange({ ...value, mainWork: value.mainWork === main ? "" : main });
  }

  function toggleOtherWork(option: string) {
    const current = value.otherWork ?? [];
    if (current.includes(option)) {
      onChange({ ...value, otherWork: current.filter((o) => o !== option) });
    } else {
      onChange({ ...value, otherWork: [...current, option] });
    }
  }

  const showSkipReason = value.status === "Partial" || value.status === "Skipped";

  return (
    <div className="border-b border-border bg-card">
      {/* Header row — tap to expand */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-4 min-h-[56px] text-left"
      >
        <span className="font-semibold text-sm text-foreground">{areaName}</span>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "text-xs font-medium px-2 py-0.5 rounded border",
              statusBadgeClass(value.status)
            )}
          >
            {value.status}
          </span>
          <svg
            className={cn(
              "text-muted-foreground transition-transform duration-200",
              open ? "rotate-180" : "rotate-0"
            )}
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </button>

      {open ? (
        <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
          {/* Status pills */}
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
              Status
            </p>
            <div className="flex gap-2 flex-wrap">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "px-3 py-2 rounded border text-sm font-medium transition-colors min-h-[44px]",
                    statusPillActive(s, value.status)
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Skip reason */}
          {showSkipReason ? (
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                Reason
              </p>
              <input
                type="text"
                value={value.skipReason}
                onChange={(e) => onChange({ ...value, skipReason: e.target.value })}
                placeholder="Why was this skipped or partial?"
                className="w-full min-h-[48px] px-3 py-2 rounded border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground"
              />
            </div>
          ) : null}

          {/* Main work — single select */}
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
              Main Work
            </p>
            <div className="space-y-1">
              {options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setMainWork(opt)}
                  className={cn(
                    "w-full text-left px-3 py-3 rounded border text-sm transition-colors min-h-[48px] flex items-center gap-2",
                    value.mainWork === opt
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-border hover:bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center",
                      value.mainWork === opt ? "border-primary-foreground" : "border-muted-foreground"
                    )}
                  >
                    {value.mainWork === opt ? (
                      <span className="w-2 h-2 rounded-full bg-primary-foreground" />
                    ) : null}
                  </span>
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Other work — multi-select */}
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
              Other Work
            </p>
            <div className="space-y-1">
              {options.map((opt) => {
                const checked = (value.otherWork ?? []).includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOtherWork(opt)}
                    className={cn(
                      "w-full text-left px-3 py-3 rounded border text-sm transition-colors min-h-[48px] flex items-center gap-2",
                      checked
                        ? "bg-secondary text-foreground border-primary/40"
                        : "bg-background text-foreground border-border hover:bg-secondary"
                    )}
                  >
                    <span
                      className={cn(
                        "w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center",
                        checked ? "border-primary bg-primary" : "border-muted-foreground bg-card"
                      )}
                    >
                      {checked ? (
                        <svg
                          className="text-primary-foreground"
                          width="10"
                          height="10"
                          viewBox="0 0 12 12"
                          fill="none"
                        >
                          <path
                            d="M2 6l3 3 5-5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
