import { useEffect, useState } from 'react';

/**
 * Mantiene actualizada la fecha y hora local del dispositivo cada minuto
 * y al volver a enfocar la aplicación.
 */
export function useNowTick(intervalMs = 60_000): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const updateNow = () => setNow(new Date());
    const timer = window.setInterval(updateNow, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        updateNow();
      }
    };
    window.addEventListener('focus', updateNow);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return now;
}
