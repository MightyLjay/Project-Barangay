import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';

// Full class names so Tailwind can see them at build time.
const STYLES = {
  // The one solid red block on the screen: nothing else competes with it.
  help: {
    card: 'border-help bg-help text-white hover:border-help-dark hover:bg-help-dark active:bg-help-dark',
    iconBox: 'border-2 border-white/85 text-white',
    description: 'text-white/90',
    chevron: 'text-white/85',
  },
  // Important but not an emergency: white with an ink border; green stays I'm Safe's color.
  safe: {
    card: 'border-ink bg-white text-ink hover:bg-safe-tint active:bg-safe-tint',
    iconBox: 'bg-safe text-white',
    description: 'text-muted',
    chevron: 'text-ink',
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
      className={`flex min-h-24 items-center gap-4 rounded-md border-2 px-4 py-4 transition-colors duration-150 ease-out lg:min-h-28 lg:gap-5 lg:px-6 ${style.card}`}
    >
      <span
        className={`flex size-13 shrink-0 items-center justify-center rounded-full lg:size-14 ${style.iconBox}`}
      >
        <Icon aria-hidden="true" className="size-7 lg:size-8" strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="type-heading text-[1.75rem] leading-none lg:text-[2.125rem]">{title}</span>
        <span className={`text-base leading-snug ${style.description}`}>{description}</span>
      </span>
      <ChevronRight aria-hidden="true" className={`size-6 shrink-0 ${style.chevron}`} />
    </Link>
  );
}
