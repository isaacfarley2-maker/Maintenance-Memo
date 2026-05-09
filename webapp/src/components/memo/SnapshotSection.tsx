import { cn } from "@/lib/utils";
import { FlagChips } from "./FlagChips";

const DAY_TYPES = [
  "Mow day",
  "Spray day",
  "Cultural",
  "Event prep",
  "Holiday/no maint",
  "Other",
];

const COURSE_STATUSES = [
  { label: "All systems normal", color: "green" },
  { label: "Minor issue", color: "yellow" },
  { label: "Major issue", color: "red" },
  { label: "Closed", color: "gray" },
];

interface SnapshotData {
  date: string;
  dayType: string;
  crewCount: number;
  courseStatus: string;
  overallUpdate: string;
  quickFlags: string[];
  paulFollowUp: string;
  tomorrowCarryover: string;
}

interface SnapshotSectionProps {
  data: SnapshotData;
  onChange: (field: keyof SnapshotData, value: string | number | string[]) => void;
}

function statusColorClass(color: string, active: boolean): string {
  if (!active) {
    return "bg-card text-foreground border-border hover:bg-secondary";
  }
  switch (color) {
    case "green":
      return "bg-emerald-900 text-white border-emerald-900";
    case "yellow":
      return "bg-yellow-500 text-white border-yellow-500";
    case "red":
      return "bg-red-600 text-white border-red-600";
    case "gray":
      return "bg-gray-500 text-white border-gray-500";
    default:
      return "bg-primary text-primary-foreground border-primary";
  }
}

export function SnapshotSection({ data, onChange }: SnapshotSectionProps) {
  return (
    <div className="space-y-5">
      {/* Date */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Date
        </label>
        <input
          type="date"
          value={data.date}
          onChange={(e) => onChange("date", e.target.value)}
          className="w-full min-h-[48px] px-3 py-2 rounded border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Day Type */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Day Type
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {DAY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onChange("dayType", type)}
              className={cn(
                "flex-shrink-0 px-3 py-2 rounded border text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap",
                data.dayType === type
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-secondary"
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Crew Count */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Crew Count
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange("crewCount", Math.max(0, data.crewCount - 1))}
            className="w-12 h-12 rounded border border-border bg-card text-foreground text-xl font-semibold flex items-center justify-center hover:bg-secondary active:bg-muted transition-colors"
          >
            −
          </button>
          <span className="text-2xl font-semibold text-foreground w-10 text-center tabular-nums">
            {data.crewCount}
          </span>
          <button
            type="button"
            onClick={() => onChange("crewCount", data.crewCount + 1)}
            className="w-12 h-12 rounded border border-border bg-card text-foreground text-xl font-semibold flex items-center justify-center hover:bg-secondary active:bg-muted transition-colors"
          >
            +
          </button>
        </div>
      </div>

      {/* Course Status */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Course Status
        </label>
        <div className="flex flex-wrap gap-2">
          {COURSE_STATUSES.map(({ label, color }) => (
            <button
              key={label}
              type="button"
              onClick={() => onChange("courseStatus", label)}
              className={cn(
                "px-3 py-2 rounded border text-sm font-medium transition-colors min-h-[44px]",
                statusColorClass(color, data.courseStatus === label)
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Overall Update */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Overall Update
        </label>
        <input
          type="text"
          value={data.overallUpdate}
          onChange={(e) => onChange("overallUpdate", e.target.value)}
          placeholder="Today's brief summary..."
          className="w-full min-h-[48px] px-3 py-2 rounded border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground"
        />
      </div>

      {/* Quick Flags */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Quick Flags
        </label>
        <FlagChips
          selected={data.quickFlags}
          onChange={(flags) => onChange("quickFlags", flags)}
        />
      </div>

      {/* Paul Follow Up */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Paul Follow-Up
          <span className="ml-1 text-muted-foreground normal-case tracking-normal font-normal">
            (optional)
          </span>
        </label>
        <textarea
          value={data.paulFollowUp}
          onChange={(e) => onChange("paulFollowUp", e.target.value)}
          placeholder="Items for Paul's attention..."
          rows={3}
          className="w-full px-3 py-2 rounded border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground resize-none"
        />
      </div>

      {/* Tomorrow Carryover */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
          Tomorrow Carryover
          <span className="ml-1 text-muted-foreground normal-case tracking-normal font-normal">
            (optional)
          </span>
        </label>
        <textarea
          value={data.tomorrowCarryover}
          onChange={(e) => onChange("tomorrowCarryover", e.target.value)}
          placeholder="What rolls over to tomorrow..."
          rows={3}
          className="w-full px-3 py-2 rounded border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground resize-none"
        />
      </div>
    </div>
  );
}
