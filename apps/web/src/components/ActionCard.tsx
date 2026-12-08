import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';

// Full class names so Tailwind can see them at build time.
const STYLES = {
  // The one solid red block on the screen — nothing else competes with it.
  help: {
    card: 'bg-help text-white shadow-md hover:bg-help-dark active:bg-help-dark',
    iconBox: 'bg-white/15 text-white',
    description: 'text-white/90',
    chevron: 'text-white/80',
  },
  // Important but not an emergency: outlined so it stands out without shouting.
  safe: {
    card: 'border-2 border-safe bg-white text-safe hover:bg-green-50 active:bg-green-50',
    iconBox: 'bg-safe text-white',
    description: 'text-muted',
    chevron: 'text-safe',
  },
} as const;

type Props = {
  to: string;
  tone: keyof typeof STYLES;
  icon: LucideIcon;
  title: string;
  description: string;
};

/** A primary action: large, high-contrast, and impossible to miss. */
export function ActionCard({ to, tone, icon: Icon, title, description }: Props) {
  const style = STYLES[tone];
  return (
    <Link
      to={to}
      className={`flex min-h-24 items-center gap-4 rounded-lg px-4 py-4 transition-colors lg:min-h-32 lg:gap-5 lg:px-6 ${style.card}`}
    >
      <span
        className={`flex size-14 shrink-0 items-center justify-center rounded-md ${style.iconBox}`}
      >
        <Icon aria-hidden="true" className="size-8" strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xl leading-tight font-bold">{title}</span>
        <span className={`mt-0.5 text-base ${style.description}`}>{description}</span>
      </span>
      <ChevronRight aria-hidden="true" className={`size-6 shrink-0 ${style.chevron}`} />
    </Link>
  );
}
