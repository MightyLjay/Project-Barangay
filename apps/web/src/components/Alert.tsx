import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

// Full class names so Tailwind can see them at build time.
const TONES = {
  warning: 'border-amber-500 bg-amber-50 text-amber-950',
  info: 'border-info bg-blue-50 text-slate-900',
  success: 'border-safe bg-green-50 text-slate-900',
} as const;

const ICON_COLORS = {
  warning: 'text-amber-700',
  info: 'text-info',
  success: 'text-safe',
} as const;

type Props = {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  children: ReactNode;
  /** Buttons shown on the right (or below, on narrow screens). */
  actions?: ReactNode;
};

/** Full-width status message with a colored left rule — the formal "notice" pattern. */
export function Alert({ tone, icon: Icon, children, actions }: Props) {
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-l-4 px-4 py-3 ${TONES[tone]}`}
    >
      <Icon aria-hidden="true" className={`size-6 shrink-0 ${ICON_COLORS[tone]}`} strokeWidth={2} />
      <p className="min-w-0 flex-1 text-base font-medium">{children}</p>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
