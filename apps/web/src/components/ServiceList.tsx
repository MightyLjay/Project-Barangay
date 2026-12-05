import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';

/** A titled group of navigation rows inside one bordered panel. */
export function ServiceList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
        {children}
      </ul>
    </section>
  );
}

// Full class names so Tailwind can see them at build time.
const ICON_TONES = {
  info: 'bg-blue-50 text-info',
  ink: 'bg-slate-100 text-ink',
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
        className="flex min-h-20 items-center gap-4 px-4 py-3 hover:bg-slate-50 active:bg-slate-100"
      >
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-md ${ICON_TONES[tone]}`}
        >
          <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lg leading-tight font-semibold text-ink">{title}</span>
          <span className="text-base text-muted">{description}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}
