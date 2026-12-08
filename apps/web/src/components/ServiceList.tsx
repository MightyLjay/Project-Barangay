import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';

/** A titled group of navigation rows inside one bordered panel. */
export function ServiceList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="type-label mb-2 text-muted">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-white">
        {children}
      </ul>
    </section>
  );
}

// Full class names so Tailwind can see them at build time.
const ICON_TONES = {
  info: 'bg-info-tint text-info',
  ink: 'bg-surface text-ink',
} as const;

type RowProps = {
  to: string;
  icon: LucideIcon;
  tone: keyof typeof ICON_TONES;
  title: string;
  description: string;
};

export function ServiceRow({ to, icon: Icon, tone, title, description }: RowProps) {
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-20 items-center gap-4 px-4 py-3 hover:bg-surface active:bg-line/40"
      >
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-md ${ICON_TONES[tone]}`}
        >
          <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-heading text-xl text-ink">{title}</span>
          <span className="text-base text-muted">{description}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-muted" />
      </Link>
    </li>
  );
}
