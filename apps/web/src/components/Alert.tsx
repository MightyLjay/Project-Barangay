import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

// Full class names so Tailwind can see them at build time. Amber marks the one thing that needs
// attention (offline, not sent yet); it never carries red.
const TONES = {
  warning: { box: 'border-mark bg-mark-tint', icon: 'bg-mark text-ink' },
  info: { box: 'border-info/45 bg-info-tint', icon: 'bg-info text-white' },
  success: { box: 'border-safe/45 bg-safe-tint', icon: 'bg-safe text-white' },
} as const;

type Props = {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  children: ReactNode;
  /** Buttons shown on the right (or below, on narrow screens). */
  actions?: ReactNode;
};

/** A status notice: a tinted, fully bordered strip with its icon in a filled circle. */
export function Alert({ tone, icon: Icon, children, actions }: Props) {
  const style = TONES[tone];
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border px-4 py-3 ${style.box}`}
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${style.icon}`}
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </span>
      <p className="min-w-0 flex-1 text-base font-medium text-ink">{children}</p>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
