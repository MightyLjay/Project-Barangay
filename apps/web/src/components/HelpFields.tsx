import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CircleHelp,
  Droplets,
  HeartPulse,
  House,
  LifeBuoy,
  Minus,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { HELP_REQUEST_TYPES, MAX_PEOPLE, type HelpRequestType } from '@barangay/shared';
import { errorClass } from './formStyles';

/** One icon per kind of help, used everywhere a request is shown. */
export const HELP_TYPE_ICONS: Record<HelpRequestType, LucideIcon> = {
  rescue: LifeBuoy,
  medical: HeartPulse,
  food_water: Droplets,
  shelter: House,
  other: CircleHelp,
};

/** Large tiles for "What do you need?" — used by residents and by responders logging a call. */
export function HelpTypePicker({
  value,
  onChange,
  error,
  children,
}: {
  value: HelpRequestType | null;
  onChange: (type: HelpRequestType) => void;
  error?: string;
  /** Extra notes shown under the tiles. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 type-heading text-xl text-ink">{t('help.typeHeading')}</legend>
      <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        {HELP_REQUEST_TYPES.map((option) => {
          const Icon = HELP_TYPE_ICONS[option];
          const selected = value === option;
          return (
            <label
              key={option}
              className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-md border-2 bg-white px-3 py-2 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink ${
                selected ? 'border-help bg-red-50' : 'border-line hover:border-field'
              } ${option === 'other' ? 'min-[360px]:col-span-2' : ''}`}
            >
              <input
                type="radio"
                name="type"
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                className="sr-only"
              />
              <Icon
                aria-hidden="true"
                className={`size-7 shrink-0 ${selected ? 'text-help' : 'text-ink'}`}
              />
              <span className="flex min-w-0 flex-col">
                <span className="text-base leading-tight font-bold text-ink">
                  {t(`help.type.${option}`)}
                </span>
                <span className="text-sm text-muted">{t(`help.typeHint.${option}`)}</span>
              </span>
            </label>
          );
        })}
      </div>
      {error && <p className={errorClass}>{error}</p>}
      {children}
    </fieldset>
  );
}

/** − [ 3 ] + with 56 px buttons: easy with wet or shaking hands. */
export function PeopleStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (count: number) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const clamp = (n: number) => Math.min(MAX_PEOPLE, Math.max(1, n));
  // What is typed, while typing: the box may be empty for a moment ("1" erased to type "5").
  // Forcing it back to a number on every key would turn that into "15".
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className="type-heading text-xl text-ink">
        {t('help.peopleHeading')}
      </span>
      <div className="flex items-center gap-2" role="group" aria-labelledby={id}>
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= 1}
          aria-label={t('help.fewer')}
          className="flex size-14 items-center justify-center rounded-md border-2 border-ink text-ink hover:bg-surface disabled:opacity-40"
        >
          <Minus aria-hidden="true" className="size-6" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_PEOPLE}
          value={typed ?? value}
          onChange={(e) => {
            const text = e.target.value;
            setTyped(text);
            const n = Math.round(Number(text));
            if (text.trim() !== '' && Number.isFinite(n)) onChange(clamp(n));
          }}
          onBlur={() => setTyped(null)}
          aria-labelledby={id}
          className="h-14 w-24 rounded-md border border-line bg-white text-center text-2xl font-bold text-ink"
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          aria-label={t('help.more')}
          className="flex size-14 items-center justify-center rounded-md border-2 border-ink text-ink hover:bg-surface"
        >
          <Plus aria-hidden="true" className="size-6" />
        </button>
      </div>
    </div>
  );
}
