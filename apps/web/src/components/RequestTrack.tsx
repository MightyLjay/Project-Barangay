import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import type { HelpStep, StepState } from '../lib/helpSteps';

// Full class names so Tailwind can see them at build time.
const DOT: Record<StepState, string> = {
  done: 'bg-ink text-white',
  current: 'scale-[1.18] bg-mark text-ink',
  todo: 'border-2 border-field bg-white text-muted',
};
const LABEL: Record<StepState, string> = {
  done: 'text-ink',
  current: 'text-ink',
  todo: 'text-muted',
};

type Props = {
  steps: HelpStep[];
  /** Across the page (Home) or down it (the request's own page). */
  direction: 'across' | 'down';
  /** Text for the step being waited on, e.g. "Waiting" or "Waiting for signal". */
  waitingText: (step: HelpStep) => string;
  /** Hide the step names on phones (Home shows a one-line summary there instead). */
  compactOnPhone?: boolean;
};

/**
 * The signature of the resident app: a help request drawn as a dated track, like a storm's on a
 * weather bulletin. Done points are ink with a check, the step being waited on is amber, later
 * steps are hollow; each point says its state in words too, never by color alone.
 */
export function RequestTrack({ steps, direction, waitingText, compactOnPhone }: Props) {
  const { t } = useTranslation();
  const across = direction === 'across';
  const hideOnPhone = compactOnPhone ? 'max-md:sr-only' : '';

  return (
    <ol
      aria-label={t('help.track.label')}
      className={
        across ? 'track-across grid auto-cols-fr grid-flow-col' : 'track-down flex flex-col'
      }
    >
      {steps.map((step, index) => {
        const next = steps[index + 1];
        const detail =
          step.state === 'current'
            ? waitingText(step)
            : step.state === 'done'
              ? step.detail
              : undefined;
        return (
          <li
            key={step.key}
            data-link={next && next.state !== 'todo' ? 'done' : undefined}
            className={
              across
                ? 'track-step flex flex-col items-center px-1 text-center'
                : 'track-step grid grid-cols-[var(--track-dot)_minmax(0,1fr)] gap-x-4 pb-6 last:pb-0'
            }
          >
            <span
              aria-hidden="true"
              className={`relative z-10 flex size-(--track-dot) shrink-0 items-center justify-center rounded-full font-display text-lg font-bold tabular-nums ring-4 ring-white ${DOT[step.state]}`}
            >
              {step.state === 'done' ? <Check className="size-5" strokeWidth={3} /> : index + 1}
            </span>
            <span
              className={`flex flex-col ${across ? 'mt-3 items-center gap-0.5' : 'min-h-(--track-dot) justify-center gap-0.5'} ${hideOnPhone}`}
            >
              <span
                className={`type-heading text-[1.0625rem] leading-[1.15] lg:text-[1.125rem] ${LABEL[step.state]}`}
              >
                {step.label}
              </span>
              {detail ? (
                <span
                  className={`type-label tabular-nums ${step.state === 'current' ? 'text-ink' : 'text-muted'}`}
                >
                  {detail}
                </span>
              ) : null}
              <span className="sr-only">
                {step.state === 'done'
                  ? t('help.track.done')
                  : step.state === 'todo'
                    ? t('help.track.notYet')
                    : ''}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
