interface PaulSectionProps {
  value: string;
  onChange: (value: string) => void;
}

export function PaulSection({ value, onChange }: PaulSectionProps) {
  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Free-form notes for Paul..."
        rows={5}
        className="w-full px-3 py-3 rounded border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground resize-none min-h-[120px]"
      />
    </div>
  );
}
