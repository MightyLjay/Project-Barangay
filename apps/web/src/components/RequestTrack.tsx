import { useTranslation } from 'react-i18next';

export type TrackState = 'done' | 'current' | 'todo';
export type TrackStep = { key: string; label: string; state: TrackState; time?: string };

/*
 * A help request's progress as the bulletin's dated track, on the sea band of its status screen:
 * the same cased ink line and ringed points as Home's alert track and the portfolio's storm track.
 * Done points are ink; the step it is waiting on now is amber ("this one"); steps still to come
 * are open rings on a dashed line. Positions come from fixed classes (the CSP forbids inline
 * styles): equal columns, the line from the first point's centre to the last's.
 */
const COLUMNS: Record<number, string> = { 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' };
const SPAN: Record<number, string> = {
  3: 'inset-x-[16.6667%]',
  4: 'inset-x-[12.5%]',
  5: 'inset-x-[10%]',
};
const START: Record<number, string> = {
  3: 'left-[16.6667%]',
  4: 'left-[12.5%]',
  5: 'left-[10%]',
};
const SOLID: Record<number, string[]> = {
  3: ['w-0', 'w-[33.3333%]', 'w-[66.6667%]'],
  4: ['w-0', 'w-[25%]', 'w-[50%]', 'w-[75%]'],
  5: ['w-0', 'w-[20%]', 'w-[40%]', 'w-[60%]', 'w-[80%]'],
};

export function RequestTrack({ steps }: { steps: TrackStep[] }) {
  const { t } = useTranslation();
  const n = steps.length;
  const reached = steps.reduce((last, step, i) => (step.state === 'todo' ? last : i), 0);
  const top = 'top-[0.6875rem] sm:top-[0.8125rem]';

  return (
    <div className="relative">
      {/* Ahead: a dashed white line across the whole span; behind: the cased ink line. */}
      <div
        aria-hidden="true"
        className={`absolute ${top} -translate-y-1/2 border-t-[3px] border-dashed border-white/70 ${SPAN[n]}`}
      />
      <div
        aria-hidden="true"
        className={`absolute ${top} h-2 -translate-y-1/2 rounded-full bg-white ${START[n]} ${SOLID[n]![reached]}`}
      >
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-chart" />
      </div>

      <ol aria-label={t('help.trackLabel')} className={`relative grid ${COLUMNS[n]}`}>
        {steps.map((step) => (
          <li key={step.key} className="flex min-w-0 flex-col items-center gap-2 text-center">
            <span
              aria-hidden="true"
              className={`size-[1.375rem] shrink-0 rounded-full ring-[3px] sm:size-[1.625rem] ${
                step.state === 'done'
                  ? 'bg-chart ring-white'
                  : step.state === 'current'
                    ? 'scale-125 bg-signal-amber ring-white'
                    : 'bg-sea ring-white/70'
              }`}
            />
            <span className="flex flex-col px-0.5 leading-tight">
              <span
                className={`text-xs font-semibold text-balance sm:text-sm ${
                  step.state === 'todo' ? 'text-sea-ink' : 'text-white'
                }`}
              >
                {step.label}
                <span className="sr-only"> ({t(`help.stepState.${step.state}`)})</span>
              </span>
              {step.time && (
                <span className="mt-0.5 font-display text-sm leading-none tabular-nums sm:text-lg">
                  {step.time}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
