import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import type { AuditLogEntry } from '@barangay/shared';
import { Alert } from '../../components/Alert';
import { AUDIT_PAGE_SIZE, fetchAuditLog } from '../../lib/admin';
import { formatDateTime } from '../../lib/format';
import { PageTitle, secondaryButton, useErrorMessage, useServerData } from '../ui';

/**
 * Who changed what, newest first (Data Privacy Act: accountability). Read-only — nobody, admins
 * included, can edit or delete entries from the app.
 */
export default function ManageAudit() {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const first = useServerData(() => fetchAuditLog(), []);
  const [older, setOlder] = useState<AuditLogEntry[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const entries = [...(first.data ?? []), ...older];

  async function loadOlder() {
    const last = entries.at(-1);
    if (!last) return;
    setBusy(true);
    setError(null);
    try {
      const page = await fetchAuditLog(last.id);
      setOlder((current) => [...current, ...page]);
      if (page.length < AUDIT_PAGE_SIZE) setDone(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const failure = first.error ?? error;
  const more = !done && (first.data?.length ?? 0) >= AUDIT_PAGE_SIZE;
  return (
    <div className="flex flex-col gap-5">
      <PageTitle
        back={{ to: '/staff/manage', label: t('manage.title') }}
        title={t('manage.auditTitle')}
        hint={t('manage.auditLongHint')}
      />
      {failure != null && (
        <Alert tone="warning" icon={TriangleAlert}>
          {errorMessage(failure)}
        </Alert>
      )}
      <div className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="w-full min-w-[44rem] border-collapse text-base">
          <thead>
            <tr className="border-b-2 border-line text-left">
              <th scope="col" className="px-4 py-2 font-semibold text-muted">
                {t('manage.auditWhen')}
              </th>
              <th scope="col" className="px-4 py-2 font-semibold text-muted">
                {t('manage.auditWho')}
              </th>
              <th scope="col" className="px-4 py-2 font-semibold text-muted">
                {t('manage.auditWhat')}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-b border-line align-top last:border-0">
                <td className="px-4 py-2 whitespace-nowrap text-slate-900 tabular-nums">
                  {formatDateTime(entry.createdAt, i18n.language)}
                </td>
                <td className="px-4 py-2 text-slate-900">
                  {entry.actorName ?? t('staff.actorSystem')}
                </td>
                <td className="px-4 py-2">
                  <details>
                    {/* The summary's text is the action name below (the rule can't see it). */}
                    {/* eslint-disable-next-line jsx-a11y/control-has-associated-label */}
                    <summary className="cursor-pointer font-mono text-sm text-ink">
                      {entry.action}
                      {entry.entityId ? ` · ${entry.entityType} ${entry.entityId}` : ''}
                    </summary>
                    <pre className="mt-2 max-h-80 overflow-auto rounded bg-surface p-3 text-xs text-slate-900">
                      {JSON.stringify({ before: entry.before, after: entry.after }, null, 2)}
                    </pre>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more && (
        <button
          type="button"
          onClick={() => void loadOlder()}
          disabled={busy}
          className={`${secondaryButton} self-start`}
        >
          {t('manage.auditOlder')}
        </button>
      )}
    </div>
  );
}
