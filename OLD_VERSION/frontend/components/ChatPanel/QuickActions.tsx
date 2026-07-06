interface QuickActionsProps {
  onActionClick: (prompt: string) => void;
}

const SHORTCUT_PROMPTS = [
  "Why did the last failure fail?",
  "Show only failures",
  "Run full sweep now",
  "Explain the spacing warning"
];

export function QuickActions({ onActionClick }: QuickActionsProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary select-none">
        Quick Action Suggestions
      </span>
      <div className="flex flex-wrap gap-1.5">
        {SHORTCUT_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onActionClick(prompt)}
            className="text-[11px] font-sans text-left px-2.5 py-1.5 rounded-md bg-surface-elevated hover:bg-surface-overlay text-text-secondary hover:text-text-primary border border-border-subtle transition-colors cursor-pointer select-none"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
export default QuickActions;
