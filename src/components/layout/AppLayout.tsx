import {
  ArrowLeft,
  CalendarDays,
  Car,
  CheckSquare,
  HeartPulse,
  Home,
  ShoppingBasket,
  Type,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { NotificationPermissionState } from '../../hooks/useFamilyNotifications';
import type { AppSection, Family, FamilyMember } from '../../types/family';
import {
  NotificationPermissionButton,
  PWAInstallButton,
} from '../common/PWAControls';
import { MemberAvatar } from '../common/UIPrimitives';

interface AppLayoutProps {
  family: Family;
  activeMember: FamilyMember;
  activeSection: AppSection;
  notificationPermission: NotificationPermissionState;
  notificationsEnabled: boolean;
  onRequestNotificationsPermission: () => void;
  onNavigate: (section: AppSection) => void;
  onSwitchProfile: () => void;
  onToggleLargeView: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: Exclude<AppSection, 'inicio'>;
  label: string;
  icon: typeof Car;
}> = [
  { id: 'traslados', label: 'Traslados', icon: Car },
  { id: 'calendario', label: 'Calendario', icon: CalendarDays },
  { id: 'salud', label: 'Salud', icon: HeartPulse },
  { id: 'listas', label: 'Listas', icon: ShoppingBasket },
  { id: 'tareas', label: 'Tareas', icon: CheckSquare },
];

export function AppLayout({
  family,
  activeMember,
  activeSection,
  notificationPermission,
  notificationsEnabled,
  onRequestNotificationsPermission,
  onNavigate,
  onSwitchProfile,
  onToggleLargeView,
  children,
}: AppLayoutProps) {
  const isLarge = activeMember.largeView;

  return (
    <div
      className={`min-h-screen bg-[#FBF9F5] text-[#1C2522] flex flex-col ${
        isLarge ? 'vista-grande' : ''
      }`}
    >
      {/* Barra superior fija: 3 zonas claras */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E6E1D6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zona 1: Marca (lleva al Inicio) */}
          <button
            type="button"
            onClick={() => onNavigate('inicio')}
            className="flex items-center gap-2.5 text-left rounded-xl py-1 px-1.5 hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
              <Home className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1C2522]">
              Nido
            </span>
          </button>

          {/* Zona 2: 5 botones grandes de navegación en escritorio */}
          <nav
            aria-label="Módulos principales"
            className="hidden md:flex items-center gap-2 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[44px] px-3.5 py-2 rounded-2xl font-semibold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2D6A4F] text-white'
                      : 'text-[#4B5853] hover:bg-[#F3EFE6] hover:text-[#1C2522]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zona 3: Perfil activo y botón para cambiar de integrante */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSwitchProfile}
              className="min-h-[44px] pl-2 pr-3.5 py-1.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0"
            >
              <MemberAvatar member={activeMember} size="sm" />
              <span
                translate="no"
                className="font-semibold text-sm sm:text-base text-[#1C2522] max-w-[110px] truncate notranslate"
              >
                {activeMember.name}
              </span>
              <span className="text-xs font-semibold text-[#2D6A4F] inline-flex items-center gap-1">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Cambiar</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Barra de herramientas del perfil: Selector visible de Modo Lectura Grande + Volver a Inicio */}
      <div className="bg-[#F3EFE6]/70 border-b border-[#E6E1D6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {activeSection !== 'inicio' ? (
              <button
                type="button"
                onClick={() => onNavigate('inicio')}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-white border border-[#D4CEC2] hover:bg-[#FAF8F4] text-[#1C2522] font-semibold text-sm sm:text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Volver a Inicio (Hoy)</span>
              </button>
            ) : (
              <p className="text-sm sm:text-base font-medium text-[#4B5853]">
                {family.name} · Sesión de{' '}
                <span translate="no" className="font-bold text-[#1C2522] notranslate">
                  {activeMember.name}
                </span>{' '}
                ({activeMember.role === 'admin' ? 'Adulto Administrador' : 'Juvenil'})
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <NotificationPermissionButton
              permission={notificationPermission}
              enabled={notificationsEnabled}
              onClick={onRequestNotificationsPermission}
            />
            <PWAInstallButton compact />
            <button
              type="button"
              role="switch"
              aria-checked={isLarge}
              onClick={onToggleLargeView}
              className={`min-h-[44px] px-4 py-2 rounded-2xl border font-semibold text-sm sm:text-base flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 ${
                isLarge
                  ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
                  : 'bg-white border-[#D4CEC2] text-[#1C2522] hover:bg-[#FAF8F4]'
              }`}
            >
              <Type className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                Vista Grande: {isLarge ? 'Activada' : 'Normal'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12">
        {children}
      </main>

      {/* Barra de navegación fija inferior en móviles (máximo 5 botones con Ícono + Texto) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6E1D6]"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  active ? 'text-[#2D6A4F] font-bold bg-[#E8F3ED]/60' : 'text-[#4B5853] font-medium'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-[11px] leading-none truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
