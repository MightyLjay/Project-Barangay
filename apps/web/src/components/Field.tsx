import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useBulletin } from './bulletin';
import { errorClass, inputClass } from './formStyles';

/*
 * Form styles for both frames. Resident screens (the bulletin look): white fields with an ink-2
 * border, legends in the condensed face, errors in bold ink with a warning icon (red is kept for
 * Request Help and 911, amber for "this one"). Staff screens keep the navy look until they move.
 */
const BULLETIN = {
  input:
    'min-h-12 w-full rounded-md border border-chart-2/60 bg-white px-3 text-base text-chart aria-invalid:border-2 aria-invalid:border-chart',
  label: 'text-base font-semibold',
  hint: 'text-sm text-chart-2',
  legend: 'mb-3 font-display text-2xl leading-none uppercase',
  error: 'text-base font-bold text-chart',
};

const STAFF = {
  input: inputClass,
  label: 'text-base font-semibold text-ink',
  hint: 'text-sm text-muted',
  legend: 'mb-2 text-lg font-bold text-ink',
  error: errorClass,
};

export function useFieldStyles() {
  return useBulletin() ? BULLETIN : STAFF;
}

export function FieldError({ children, id }: { children: ReactNode; id?: string }) {
  const bulletin = useBulletin();
  return (
    <p id={id} className={`flex items-start gap-1.5 ${bulletin ? BULLETIN.error : STAFF.error}`}>
      {bulletin && (
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2.25} />
      )}
      {children}
    </p>
  );
}

/** Resident buttons on paper: ink (main), outlined ink (second), and the red Request Help. */
export const BUTTON_INK =
  'flex min-h-12 items-center justify-center gap-2 rounded-md bg-chart px-4 text-base font-semibold text-white transition-colors duration-150 ease-out hover:bg-chart-2 disabled:opacity-60';
export const BUTTON_OUTLINE =
  'flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-chart bg-white px-4 text-base font-semibold text-chart transition-colors duration-150 ease-out hover:bg-paper disabled:opacity-50';
export const LINK_SEA =
  'flex min-h-11 items-center gap-2 self-start text-base font-semibold text-sea underline-offset-4 hover:underline';
