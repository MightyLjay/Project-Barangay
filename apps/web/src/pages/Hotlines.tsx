import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import type { Hotline } from '@barangay/shared';
import { PageHeader } from '../components/PageHeader';
import { SectionHeading } from '../components/SectionHeading';
import { DataFreshness } from '../components/DataFreshness';
import { useReference } from '../hooks/useReference';
import { telHref } from '../lib/format';

function HotlineRow({
  label,
  number,
  emphasis,
}: {
  label: string;
  number: string;
  emphasis?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <li className="border-b border-line">
      <a
        href={telHref(number)}
        aria-label={t('hotlines.callAria', { label, number })}
        className="flex min-h-18 items-center gap-4 py-3 pr-1 transition-colors duration-150 ease-out hover:bg-white active:bg-line/40"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base text-muted">{label}</span>
          <span
            className={`type-heading text-[1.75rem] leading-none tabular-nums ${emphasis ? 'text-help' : 'text-ink'}`}
          >
            {number}
          </span>
        </span>
        <span
          className={`flex min-h-12 shrink-0 items-center gap-2 rounded-md px-4 text-base font-semibold text-white ${
            emphasis ? 'bg-help' : 'bg-ink'
          }`}
        >
          <Phone aria-hidden="true" className="size-5" />
          {t('common.call')}
        </span>
      </a>
    </li>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <SectionHeading level="h3" title={title} />
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

/**
 * Emergency numbers. 911 is built in, so it shows even before the first download.
 * Then the LGU's own hotlines, then barangay-specific ones.
 */
export function Hotlines() {
  const { t } = useTranslation();
  const { loaded, meta, barangays, hotlines } = useReference();

  const sorted = [...hotlines]
    .filter((h) => h.number.replace(/\D/g, '') !== '911')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  const local = sorted.filter((h) => h.barangayId === null);
  const byBarangay = new Map<number, Hotline[]>();
  for (const h of sorted) {
    if (h.barangayId === null) continue;
    byBarangay.set(h.barangayId, [...(byBarangay.get(h.barangayId) ?? []), h]);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('home.hotlines')} />

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14 lg:gap-y-10">
        <Group title={t('hotlines.national')}>
          <HotlineRow label={t('emergency.hotlineLabel')} number="911" emphasis />
        </Group>

        {local.length > 0 && (
          <Group title={t('hotlines.local')}>
            {local.map((h) => (
              <HotlineRow key={h.id} label={h.label} number={h.number} />
            ))}
          </Group>
        )}

        {barangays
          .filter((b) => byBarangay.has(b.id))
          .map((b) => (
            <Group key={b.id} title={t('hotlines.barangay', { name: b.name })}>
              {byBarangay.get(b.id)!.map((h) => (
                <HotlineRow key={h.id} label={h.label} number={h.number} />
              ))}
            </Group>
          ))}
      </div>

      {loaded && <DataFreshness fetchedAt={meta?.fetchedAt} />}
    </div>
  );
}
