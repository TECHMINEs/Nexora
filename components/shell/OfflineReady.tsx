'use client';

import { useEffect } from 'react';

/** Keeps the site usable when a disaster takes the internet down. Live builds only. */
export function OfflineReady(): null {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/Nexora/sw.js', { scope: '/Nexora/' }).catch(() => {});
    }
  }, []);
  return null;
}
