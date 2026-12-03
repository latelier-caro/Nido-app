import {
  Bell,
  BellOff,
  BellRing,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { NotificationPermissionState } from '../../hooks/useFamilyNotifications';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export function NotificationPermissionButton({
  permission,
  enabled,
  onClick,
  compact = false,
}: {
  permission: NotificationPermissionState;
  enabled: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const isActive = permission === 'granted' && enabled;
  const isDenied = permission === 'denied';
  const isPaused = permission === 'granted' && !enabled;

  const label = isActive
    ? 'Notificaciones activas'
    : isDenied
    ? 'Notificaciones bloqueadas'
    : isPaused
    ? 'Activar notificaciones'
    : 'Activar notificaciones';

  const Icon = isActive ? BellRing : isDenied ? BellOff : Bell;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={permission === 'granted' ? enabled : undefined}
      title={
        isActive
          ? 'Notificaciones activas. Tocá para pausar en este dispositivo.'
          : isDenied
          ? 'Las notificaciones están bloqueadas en el navegador.'
          : 'Activar alertas cuando otro integrante sume o modifique tareas, compras o turnos'
      }
      className={`min-h-[44px] px-4 py-2 rounded-2xl border font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
        compact ? 'text-sm' : 'text-sm sm:text-base'
      } ${
        isActive
          ? 'bg-[#E8F3ED] border-[#2D6A4F] text-[#2D6A4F] hover:bg-[#D8ECE0]'
          : isDenied
          ? 'bg-[#FEF4E6] border-[#E6B87A] text-[#7A4409] hover:bg-[#FCEAD0]'
          : 'bg-white border-[#D4CEC2] text-[#1C2522] hover:bg-[#FAF8F4]'
      }`}
    >
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`min-h-[44px] px-4 py-2 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'text-sm' : 'text-sm sm:text-base'
        }`}
      >
        <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`min-h-[44px] px-4 py-2 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#1C2522] font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'text-sm' : 'text-sm sm:text-base'
          }`}
        >
          <Smartphone className="w-5 h-5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/50 backdrop-blur-xs"
          >
            <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="ios-install-title"
                    className="text-2xl font-bold text-[#1C2522]"
                  >
                    Instalar Nido en iPhone o iPad
                  </h2>
                  <p className="text-base text-[#4B5853] mt-1">
                    Seguí estos 3 pasos simples en Safari para abrirla como aplicación:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1 shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Cerrar</span>
                </button>
              </div>

              <ol className="space-y-3 text-base text-[#1C2522]">
                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FBF9F5] border border-[#E6E1D6]">
                  <Share className="w-6 h-6 text-[#2B5B84] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>1.</strong> Tocá el botón <strong>Compartir</strong> en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FBF9F5] border border-[#E6E1D6]">
                  <PlusSquare className="w-6 h-6 text-[#2D6A4F] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>2.</strong> Deslizá hacia abajo y tocá <strong>Agregar a inicio</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FBF9F5] border border-[#E6E1D6]">
                  <Smartphone className="w-6 h-6 text-[#2D6A4F] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>3.</strong> Tocá <strong>Agregar</strong> arriba a la derecha. ¡Listo!
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-2xl border border-[#E6B87A] bg-[#FEF4E6] px-4 py-3 text-sm sm:text-base font-semibold text-[#5E3507] shadow-lg"
    >
      <WifiOff className="w-5 h-5 text-[#9A5B13] shrink-0" aria-hidden="true" />
      <span>Sin conexión · Mostrando datos guardados</span>
    </div>
  );
}
