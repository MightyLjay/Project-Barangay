import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CloudDownload, RefreshCw } from 'lucide-react';
import { useConnectivity } from '../hooks/useConnectivity';
import { useNow } from '../hooks/useReference';
import { formatRelativeTime } from '../lib/format';
import { refreshReference } from '../lib/sync';

/**
 * Tells residents how old the information is — trust matters when a center may have filled up
 * an hour ago — and lets them refresh by hand when they have signal.
 */
export function DataFreshness({ fetchedAt }: { fetchedAt: number | undefined }) {
  const { t, i18n } = useTranslation();
  const online = useConnectivity();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  useNow();

  async function refresh() {
    setState('busy');
    const result = await refreshReference({ force: true });
    setState(result === 'failed' ? 'failed' : 'idle');
  }

  if (fetchedAt === undefined) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-line bg-white p-4">
        <CloudDownload aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-info" />
        <div>
          <p className="text-lg font-semibold text-ink">{t('data.notDownloaded')}</p>
          <p className="text-base text-muted">{t('data.notDownloadedHint')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-base text-muted">
      <p role="status">
        {state === 'busy'
          ? t('data.refreshing')
          : state === 'failed'
            ? t('data.refreshFailed')
            : t('data.saved', { time: formatRelativeTime(fetchedAt, i18n.language) })}
      </p>
      {online && (
        <button
          type="button"
          onClick={refresh}
          disabled={state === 'busy'}
          className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-white px-3 font-semibold text-ink hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            className={`size-5 ${state === 'busy' ? 'animate-spin motion-reduce:animate-none' : ''}`}
          />
          {t('common.refresh')}
        </button>
      )}
    </div>
  );
}
