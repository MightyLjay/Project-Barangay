import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, CircleAlert, LoaderCircle, WifiOff } from 'lucide-react';
import type { StaffHelpRequest } from '@barangay/shared';
import { usePhotoUrl } from '../components/Photo';
import { useConnectivity } from '../hooks/useConnectivity';
import { fetchPhoto } from '../lib/staff';

/** What the last fetch brought, for which request. */
type Loaded = { id: string; bytes: ArrayBuffer | null };

/**
 * The resident's photo on a request's page. Fetched when the page opens (about 100 KB) and kept
 * only while it is shown: a photo of someone's home has no reason to stay on a responder's phone.
 */
export function StaffPhoto({ request }: { request: StaffHelpRequest }) {
  const { t } = useTranslation();
  const online = useConnectivity();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const current = loaded?.id === request.id ? loaded : null;
  const url = usePhotoUrl(current?.bytes);
  const have = Boolean(current?.bytes);

  useEffect(() => {
    if (!request.hasPhoto || !online || have) return;
    const controller = new AbortController();
    fetchPhoto(request.id, controller.signal)
      .then((blob) => blob.arrayBuffer())
      .then((bytes) => setLoaded({ id: request.id, bytes }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ id: request.id, bytes: null });
      });
    return () => controller.abort();
  }, [request.id, request.hasPhoto, online, have]);

  if (!request.hasPhoto) return null;

  let body;
  if (url) {
    body = (
      <img
        src={url}
        alt={t('staff.photoAlt', { ref: request.refCode })}
        className="max-h-[28rem] w-auto max-w-full self-start rounded-md border border-rule bg-paper object-contain"
      />
    );
  } else {
    // A fetch that came back empty-handed failed; otherwise it is still on its way.
    const [Icon, text, spin] = !online
      ? [WifiOff, t('staff.photoOffline'), false]
      : current
        ? [CircleAlert, t('staff.photoFailed'), false]
        : [LoaderCircle, t('staff.photoLoading'), true];
    body = (
      <p className="flex items-center gap-2 rounded-md border border-rule bg-white px-4 py-6 text-base text-chart-2">
        <Icon aria-hidden="true" className={`size-5 ${spin ? 'motion-safe:animate-spin' : ''}`} />
        {text}
      </p>
    );
  }

  return (
    <section aria-labelledby="request-photo" className="flex flex-col gap-3">
      <h3
        id="request-photo"
        className="flex items-center gap-2 border-b-2 border-chart pb-2 font-display text-2xl leading-none uppercase"
      >
        <Camera aria-hidden="true" className="size-6" />
        {t('staff.photoHeading')}
      </h3>
      <div role="status" className="flex flex-col">
        {body}
      </div>
    </section>
  );
}
