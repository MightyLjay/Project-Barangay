import { useTranslation } from 'react-i18next';
import type { HelpRequestStatus } from '@barangay/shared';

// Full class names so Tailwind can see them. Red stays reserved for Request Help and 911:
// "New" uses the strongest neutral (navy), so it still stands out without shouting.
const STYLES: Record<HelpRequestStatus, string> = {
  new: 'bg-ink text-white',
  acknowledged: 'bg-blue-50 text-info border border-info',
  en_route: 'bg-amber-50 text-amber-900 border border-amber-500',
  resolved: 'bg-green-50 text-safe border border-safe',
  cancelled: 'bg-slate-100 text-muted border border-line',
};

export function StatusBadge({ status }: { status: HelpRequestStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded px-2 text-sm font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      {t(`staff.status.${status}`)}
    </span>
  );
}

const RANK: Record<HelpRequestStatus, number> = {
  new: 0,
  acknowledged: 1,
  en_route: 2,
  resolved: 3,
  cancelled: 3,
};

/** The status after this phone's unsent updates are applied (status only moves forward). */
export function effectiveStatus(
  server: HelpRequestStatus,
  pending: (HelpRequestStatus | null)[],
): HelpRequestStatus {
  let status = server;
  for (const next of pending) {
    if (!next || status === 'resolved' || status === 'cancelled') continue;
    if (next === 'cancelled' || RANK[next] > RANK[status]) status = next;
  }
  return status;
}

export { RANK as STATUS_RANK };
