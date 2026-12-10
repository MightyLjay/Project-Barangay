import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';

// Full class names so Tailwind can see them at build time.
const STYLES = {
  // The one solid red block on the screen: nothing else competes with it.
  help: {
    card: 'bg-help text-white hover:bg-help-dark active:bg-help-dark',
    iconBox: 'bg-white/15 text-white',
    description: 'text-white/90',
    chevron: 'text-white/80',
  },
  // Important but not an emergency: an ink outline that stands out without shouting.
  safe: {
    card: 'border-2 border-chart bg-white text-chart hover:bg-paper active:bg-paper',
    iconBox: 'bg-chart text-white',
    description: 'text-chart-2',
    chevron: 'text-chart',
  },
} as const;

type Props = {
  to: string;
  tone: keyof typeof STYLES;
  icon: LucideIcon;
  title: string;
  description: string;
  /** Phones: a tile, two side by side above the bulletin band, icon over title. */
  compact?: boolean;
};

/** A primary action: large, high-contrast, and impossible to miss. */
export function ActionCard({ to, tone, icon: Icon, title, description, compact }: Props) {
  const style = STYLES[tone];
  if (compact) {
    return (
      <Link
        to={to}
        aria-describedby={undefined}
        className={`flex min-h-24 flex-col justify-between gap-2 rounded-md px-3 py-3 transition-colors duration-150 ease-out ${style.card}`}
      >
        <span className="flex items-center justify-between">
          <span className={`flex size-10 items-center justify-center rounded-md ${style.iconBox}`}>
            <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
          </span>
          <ChevronRight aria-hidden="true" className={`size-5 ${style.chevron}`} />
        </span>
        <span className="font-display text-2xl leading-none text-balance uppercase">{title}</span>
        <span className="sr-only">{description}</span>
      </Link>
    );
  }
  return (
    <Link
      to={to}
      className={`flex min-h-24 items-center gap-4 rounded-md px-4 py-4 transition-colors duration-150 ease-out lg:min-h-28 lg:gap-5 lg:px-6 ${style.card}`}
    >
      <span
        className={`flex size-14 shrink-0 items-center justify-center rounded-md ${style.iconBox}`}
      >
        <Icon aria-hidden="true" className="size-8" strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-display text-3xl leading-none uppercase">{title}</span>
        <span className={`text-base ${style.description}`}>{description}</span>
      </span>
      <ChevronRight aria-hidden="true" className={`size-6 shrink-0 ${style.chevron}`} />
    </Link>
  );
}
