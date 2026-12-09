import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { LABEL } from './bulletin';

/** A titled group of navigation rows: a ruled list under a 2px ink head rule. */
export function ServiceList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className={`border-b-2 border-chart pb-2 text-chart-2 ${LABEL}`}>{title}</h2>
      <ul className="divide-y divide-rule border-b border-rule">{children}</ul>
    </section>
  );
}

type RowProps = {
  to: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

export function ServiceRow({ to, icon: Icon, title, description }: RowProps) {
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-20 items-center gap-4 py-3 transition-colors duration-150 ease-out hover:bg-white active:bg-white"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-chart text-white">
          <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lg leading-tight font-semibold text-chart">{title}</span>
          <span className="text-base text-chart-2">{description}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-chart-2" />
      </Link>
    </li>
  );
}
