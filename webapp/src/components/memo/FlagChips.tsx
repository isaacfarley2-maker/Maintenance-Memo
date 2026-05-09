import { cn } from "@/lib/utils";

const ALL_FLAGS = [
  "Course condition",
  "Schedule change",
  "Budget/purchase",
  "Decision needed",
  "Event impact",
  "Safety concern",
];

interface FlagChipsProps {
  selected: string[];
  onChange: (flags: string[]) => void;
}

export function FlagChips({ selected, onChange }: FlagChipsProps) {
  function toggle(flag: string) {
    if (selected.includes(flag)) {
      onChange(selected.filter((f) => f !== flag));
    } else {
      onChange([...selected, flag]);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {ALL_FLAGS.map((flag) => {
        const active = selected.includes(flag);
        return (
          <button
            key={flag}
            type="button"
            onClick={() => toggle(flag)}
            className={cn(
              "px-3 py-2 rounded text-sm font-medium border transition-colors min-h-[40px]",
              active
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:bg-secondary"
            )}
          >
            {flag}
          </button>
        );
      })}
    </div>
  );
}
