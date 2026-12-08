import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LocateFixed } from 'lucide-react';
import {
  distanceKm,
  effectiveFacilityStatus,
  FACILITY_STATUSES,
  type FacilityKind,
} from '@barangay/shared';
import { PageHeader } from '../components/PageHeader';
import { DataFreshness } from '../components/DataFreshness';
import { FacilityCard } from '../components/FacilityCard';
import { useReference } from '../hooks/useReference';
import { getPosition, type Position } from '../lib/location';

const TABS: { kind: FacilityKind; label: 'centers.tabCenters' | 'centers.tabRelief' }[] = [
  { kind: 'evacuation_center', label: 'centers.tabCenters' },
  { kind: 'relief_point', label: 'centers.tabRelief' },
];

/**
 * Evacuation centers and relief points, read from the copy saved on the phone.
 * Default order: open first, then full, then closed. "Show nearest first" uses GPS, which works
 * without mobile data.
 */
export function Centers() {
  const { t } = useTranslation();
  const { loaded, meta, barangays, facilities } = useReference();
  const [kind, setKind] = useState<FacilityKind>('evacuation_center');
  const [barangayId, setBarangayId] = useState<number | 'all'>('all');
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState<'idle' | 'busy' | 'failed'>('idle');

  const barangayNames = useMemo(
    () => new Map(barangays.map((b) => [b.id, b.name] as const)),
    [barangays],
  );

  const list = useMemo(() => {
    const rows = facilities
      .filter((f) => f.kind === kind && (barangayId === 'all' || f.barangayId === barangayId))
      .map((f) => ({
        facility: f,
        distance:
          position && f.lat != null && f.lng != null
            ? distanceKm(position, { lat: f.lat, lng: f.lng })
            : null,
        statusRank: FACILITY_STATUSES.indexOf(effectiveFacilityStatus(f)),
      }));
    return rows.sort(
      (a, b) =>
        (position ? (a.distance ?? Infinity) - (b.distance ?? Infinity) : 0) ||
        a.statusRank - b.statusRank ||
        a.facility.name.localeCompare(b.facility.name),
    );
  }, [facilities, kind, barangayId, position]);

  async function locate() {
    setLocating('busy');
    try {
      setPosition(await getPosition());
      setLocating('idle');
    } catch {
      setLocating('failed');
    }
  }

  const counts = Object.fromEntries(
    TABS.map(({ kind: k }) => [k, facilities.filter((f) => f.kind === k).length]),
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('home.evacuationCenters')} />
      {loaded && <DataFreshness fetchedAt={meta?.fetchedAt} />}

      {facilities.length > 0 && (
        <>
          {/* Phones: tabs, then filters. Laptops: one toolbar row. */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6">
            <div
              role="group"
              className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200 p-1 lg:w-[26rem] lg:shrink-0"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.kind}
                  type="button"
                  aria-pressed={kind === tab.kind}
                  onClick={() => setKind(tab.kind)}
                  className={`min-h-12 rounded-md px-2 text-base font-semibold ${
                    kind === tab.kind ? 'bg-white text-ink shadow-sm' : 'text-muted'
                  }`}
                >
                  {t(tab.label)} ({counts[tab.kind]})
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end lg:max-w-2xl">
              <label className="flex flex-1 flex-col gap-1 text-base font-semibold text-ink">
                {t('centers.barangayLabel')}
                <select
                  value={barangayId}
                  onChange={(e) =>
                    setBarangayId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="min-h-12 rounded-md border border-line bg-white px-3 text-base font-normal text-slate-900"
                >
                  <option value="all">{t('centers.allBarangays')}</option>
                  {barangays.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              {!position && (
                <button
                  type="button"
                  onClick={locate}
                  disabled={locating === 'busy'}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-info bg-white px-4 text-base font-semibold text-info hover:bg-blue-50 disabled:opacity-60"
                >
                  <LocateFixed aria-hidden="true" className="size-5" />
                  {locating === 'busy' ? t('centers.locating') : t('centers.sortNearest')}
                </button>
              )}
            </div>
          </div>
          {locating === 'failed' && (
            <p role="alert" className="text-base text-amber-800">
              {t('centers.locationFailed')}
            </p>
          )}

          {list.length === 0 ? (
            <p className="rounded-lg border border-line bg-white p-4 text-base text-muted">
              {t('centers.none')}
            </p>
          ) : (
            <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4 xl:grid-cols-3">
              {list.map(({ facility, distance }) => (
                <FacilityCard
                  key={facility.id}
                  facility={facility}
                  barangayName={barangayNames.get(facility.barangayId)}
                  distanceKm={distance}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
