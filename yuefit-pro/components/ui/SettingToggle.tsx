'use client';

import { Check, Loader2 } from 'lucide-react';

type SettingToggleProps = {
  label: string;
  description?: string;
  checked: boolean;
  loading?: boolean;
  disabled?: boolean;
  onChange: (nextValue: boolean) => void;
};

export default function SettingToggle({
  label,
  description,
  checked,
  loading = false,
  disabled = false,
  onChange,
}: SettingToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled || loading}
      onClick={() => onChange(!checked)}
      className="w-full p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-4 text-left hover:border-white/20 transition cursor-pointer disabled:opacity-60"
    >
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-semibold text-text-primary">
          {label}
        </p>
        {description && (
          <p className="text-[11px] text-text-secondary mt-0.5">{description}</p>
        )}
      </div>

      <div
        className={`shrink-0 w-10 h-6 rounded-full flex items-center px-1 transition-colors ${
          checked
            ? 'bg-accent justify-end'
            : 'bg-surface border border-border justify-start'
        }`}
      >
        <span className="w-4 h-4 rounded-full bg-[#030407] flex items-center justify-center">
          {loading ? (
            <Loader2 className="w-2.5 h-2.5 text-white animate-spin" />
          ) : checked ? (
            <Check className="w-2.5 h-2.5 text-accent stroke-[3]" />
          ) : null}
        </span>
      </div>
    </button>
  );
}