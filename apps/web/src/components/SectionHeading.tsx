import type { ReactNode } from 'react';

type Props = {
  id?: string;
  title: ReactNode;
  /** An "as of" time or other stamp, set at the rule's right end. */
  stamp?: ReactNode;
  /** A link at the right end instead of (or after) the stamp. */
  action?: ReactNode;
  level?: 'h2' | 'h3';
};

/**
 * A bulletin section head: condensed uppercase title over a 2px ink rule, with its stamp or link at
 * the right end of the rule, so a live number never stands without its time.
 */
export function SectionHeading({ id, title, stamp, action, level: Heading = 'h2' }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b-2 border-ink pb-2">
      <Heading id={id} className="type-heading text-2xl leading-[1.1] text-ink lg:text-[1.625rem]">
        {title}
      </Heading>
      {(stamp || action) && (
        <div className="flex items-center gap-4">
          {stamp && <p className="type-label text-muted tabular-nums">{stamp}</p>}
          {action}
        </div>
      )}
    </div>
  );
}
