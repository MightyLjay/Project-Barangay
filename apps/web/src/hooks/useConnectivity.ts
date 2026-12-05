import { useEffect, useState } from 'react';
import { pingServer } from '../lib/api';

const RECHECK_MS = 2 * 60 * 1000; // every 2 minutes while the app is on screen

/**
 * Whether we can reach our server right now.
 *
 * navigator.onLine is only a hint: false means definitely offline, but true can be a lie
 * (Wi-Fi with no internet). So when it says true we confirm with a tiny /health request.
 * Checks happen on open, when the network comes back, when the app returns to the
 * foreground, and on a slow timer — never while hidden, to save battery and load.
 */
export function useConnectivity(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      if (!navigator.onLine) {
        setOnline(false);
        return;
      }
      const reachable = await pingServer();
      if (!cancelled) setOnline(reachable);
    }

    function checkIfVisible() {
      if (document.visibilityState === 'visible') void check();
    }

    window.addEventListener('online', check);
    window.addEventListener('offline', check);
    document.addEventListener('visibilitychange', checkIfVisible);
    const timer = window.setInterval(checkIfVisible, RECHECK_MS);
    void check();

    return () => {
      cancelled = true;
      window.removeEventListener('online', check);
      window.removeEventListener('offline', check);
      document.removeEventListener('visibilitychange', checkIfVisible);
      window.clearInterval(timer);
    };
  }, []);

  return online;
}
