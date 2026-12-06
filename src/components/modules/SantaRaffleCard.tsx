import {
  Award,
  Check,
  RotateCcw,
  Sparkles,
  TreePine,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FamilyMember, SantaDrawState } from '../../types/family';
import { ConfirmDialog, MemberAvatar } from '../common/UIPrimitives';

interface SantaRaffleCardProps {
  members: FamilyMember[];
  activeMember: FamilyMember;
  santaDraw: SantaDrawState | null;
  onToggleCandidate: (memberId: string) => Promise<void>;
  onSaveWinner: (candidateIds: string[], winnerId: string) => Promise<void>;
  onResetDraw: () => Promise<void>;
}

interface SliceColor {
  fill: string;
  text: string;
}

const SLICE_PALETTE: SliceColor[] = [
  { fill: '#2D6A4F', text: '#FFFFFF' }, // Verde pino Nido
  { fill: '#B42318', text: '#FFFFFF' }, // Rojo navideño cálido
  { fill: '#F3DFB8', text: '#4D2C06' }, // Dorado champagne cálido
  { fill: '#3F7D58', text: '#FFFFFF' }, // Verde salvia festivo
  { fill: '#7A3B5E', text: '#FFFFFF' }, // Ciruela cálida
  { fill: '#9A5B13', text: '#FFFFFF' }, // Ámbar tostado
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

function formatDrawDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function SantaRaffleCard({
  members,
  activeMember,
  santaDraw,
  onToggleCandidate,
  onSaveWinner,
  onResetDraw,
}: SantaRaffleCardProps) {
  const currentYear = santaDraw?.year || new Date().getFullYear();

  const candidates = useMemo(() => {
    const rawIds = santaDraw?.candidateIds || [];
    const seen = new Set<string>();
    const list: FamilyMember[] = [];
    for (const id of rawIds) {
      if (seen.has(id)) continue;
      const member = members.find((m) => m.id === id);
      if (member) {
        seen.add(id);
        list.push(member);
      }
    }
    return list;
  }, [members, santaDraw?.candidateIds]);

  const winnerMember = useMemo(() => {
    if (!santaDraw?.winnerId) return null;
    return members.find((m) => m.id === santaDraw.winnerId) || null;
  }, [members, santaDraw?.winnerId]);

  const isEnrolled = candidates.some((m) => m.id === activeMember.id);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingWinnerId, setPendingWinnerId] = useState<string | null>(null);
  const [rotation, setRotation] = useState<number>(() => {
    if (!santaDraw?.winnerId || candidates.length === 0) return 0;
    const idx = candidates.findIndex((c) => c.id === santaDraw.winnerId);
    if (idx < 0) return 0;
    const sliceAngle = 360 / candidates.length;
    return (360 - idx * sliceAngle) % 360;
  });

  const spinTimeoutRef = useRef<number | null>(null);
  const localSpinActiveRef = useRef(false);
  const prevWinnerIdRef = useRef<string | null>(santaDraw?.winnerId ?? null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current !== null) {
        window.clearTimeout(spinTimeoutRef.current);
      }
    };
  }, []);

  // Sincronizar ángulo de la ruleta si otro integrante giró la ruleta en tiempo real
  useEffect(() => {
    const incomingWinnerId = santaDraw?.winnerId ?? null;
    const prevWinnerId = prevWinnerIdRef.current;
    prevWinnerIdRef.current = incomingWinnerId;

    if (!incomingWinnerId) {
      if (prevWinnerId !== null && !localSpinActiveRef.current) {
        setIsSpinning(false);
        setPendingWinnerId(null);
      }
      return;
    }

    if (localSpinActiveRef.current) {
      return;
    }

    const idx = candidates.findIndex((c) => c.id === incomingWinnerId);
    if (idx < 0 || candidates.length === 0) return;

    const sliceAngle = 360 / candidates.length;
    const targetMod = ((360 - idx * sliceAngle) % 360 + 360) % 360;

    if (prevWinnerId === null) {
      // Animar suavemente en otros dispositivos cuando aparece un nuevo ganador
      setRotation((current) => {
        const currentMod = ((current % 360) + 360) % 360;
        const deltaMod = (targetMod - currentMod + 360) % 360;
        return current + 3 * 360 + deltaMod;
      });
    } else {
      setRotation((current) => {
        const currentMod = ((current % 360) + 360) % 360;
        if (Math.abs(currentMod - targetMod) < 1) return current;
        const deltaMod = (targetMod - currentMod + 360) % 360;
        return current + deltaMod;
      });
    }
  }, [candidates, santaDraw?.winnerId]);

  const sliceColors = useMemo(() => {
    return candidates.map((_, idx) => {
      let paletteIdx = idx % SLICE_PALETTE.length;
      if (
        candidates.length > 1 &&
        idx === candidates.length - 1 &&
        paletteIdx === 0
      ) {
        paletteIdx = 2;
      }
      return SLICE_PALETTE[paletteIdx];
    });
  }, [candidates]);

  async function handleToggleParticipation() {
    if (isSpinning || winnerMember || isToggling) return;
    setIsToggling(true);
    try {
      await onToggleCandidate(activeMember.id);
    } finally {
      setIsToggling(false);
    }
  }

  function handleSpinWheel() {
    if (candidates.length < 2 || isSpinning || winnerMember) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const winnerIdx = Math.floor(Math.random() * candidates.length);
    const chosen = candidates[winnerIdx];
    const sliceAngle = 360 / candidates.length;
    const maxJitter = sliceAngle * 0.26;
    const jitter = (Math.random() * 2 - 1) * maxJitter;
    const targetMod =
      ((360 - winnerIdx * sliceAngle + jitter) % 360 + 360) % 360;

    const extraTurns = prefersReducedMotion
      ? 360
      : (5 + Math.floor(Math.random() * 3)) * 360;

    localSpinActiveRef.current = true;
    setIsSpinning(true);
    setPendingWinnerId(chosen.id);

    setRotation((current) => {
      const currentMod = ((current % 360) + 360) % 360;
      const deltaMod = (targetMod - currentMod + 360) % 360;
      return current + extraTurns + deltaMod;
    });

    const spinDurationMs = prefersReducedMotion ? 450 : 4600;
    spinTimeoutRef.current = window.setTimeout(() => {
      void (async () => {
        try {
          await onSaveWinner(
            candidates.map((c) => c.id),
            chosen.id
          );
        } finally {
          localSpinActiveRef.current = false;
          setIsSpinning(false);
          setPendingWinnerId(null);
        }
      })();
    }, spinDurationMs);
  }

  const cx = 180;
  const cy = 180;
  const radius = 152;
  const sliceAngle = candidates.length > 0 ? 360 / candidates.length : 60;
  const displayWinner = winnerMember && !isSpinning ? winnerMember : null;
  const formattedDate = formatDrawDate(santaDraw?.drawnAt);

  return (
    <section
      aria-labelledby="santa-raffle-heading"
      className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-8 space-y-6"
    >
      {/* Cabecera */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF4E6] text-[#B42318] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="santa-raffle-heading"
              className="nido-subtitle text-2xl sm:text-3xl font-bold text-[#1C2522]"
            >
              Sorteo de Papá Noel
            </h2>
            <p className="nido-body text-base text-[#4B5853] mt-1">
              Postulate de forma voluntaria, girá la ruleta en tiempo real y descubrí quién se disfraza esta Navidad {currentYear}.
            </p>
          </div>
        </div>

        {/* Botón de postulación voluntaria */}
        <button
          type="button"
          onClick={handleToggleParticipation}
          disabled={isSpinning || isToggling || Boolean(displayWinner)}
          className={`min-h-[52px] px-5 py-3 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-55 disabled:cursor-not-allowed ${
            isEnrolled
              ? 'border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#FEF3F2] hover:border-[#F5C2BE] hover:text-[#B42318] text-[#1C2522]'
              : 'bg-[#2D6A4F] hover:bg-[#23543E] text-white'
          }`}
        >
          {isEnrolled ? (
            <>
              <UserMinus className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Bajarme del sorteo</span>
            </>
          ) : (
            <>
              <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Postularme para ser Papá Noel</span>
            </>
          )}
        </button>
      </div>

      {/* Cartel festivo del ganador sincronizado */}
      {displayWinner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-3xl border-2 border-[#E6B87A] bg-[#FEF4E6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <MemberAvatar member={displayWinner} size="lg" />
            <div>
              <p className="text-sm font-bold text-[#9A5B13] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>¡Papá Noel elegido para Navidad {currentYear}!</span>
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#5E3507] mt-0.5">
                ¡<span translate="no" className="notranslate">{displayWinner.name}</span> será Papá Noel esta Navidad!
              </h3>
              <p className="text-sm font-medium text-[#7C460B] mt-1">
                {displayWinner.relation}
                {formattedDate ? ` · Sorteado el ${formattedDate}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#E6B87A] bg-white hover:bg-[#FAF4EA] text-[#5E3507] font-semibold text-base flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>Reiniciar sorteo</span>
          </button>
        </div>
      )}

      {/* Cuerpo principal: Ruleta a la izquierda, Postulados y controles a la derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Columna Ruleta SVG */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-5">
          <div
            translate="no"
            className="relative w-full max-w-[340px] sm:max-w-[360px] aspect-square flex items-center justify-center notranslate"
          >
            {/* Puntero superior fijo */}
            <div
              aria-hidden="true"
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 drop-shadow-sm"
            >
              <svg width="36" height="34" viewBox="0 0 36 34" fill="none">
                <path
                  d="M18 32L4 7C2.9 5 4.3 2.5 6.6 2.5H29.4C31.7 2.5 33.1 5 32 7L18 32Z"
                  fill="#B42318"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
              </svg>
            </div>

            {/* Disco giratorio SVG */}
            <svg
              viewBox="0 0 360 360"
              role="img"
              aria-label={
                candidates.length === 0
                  ? 'Ruleta del sorteo de Papá Noel sin postulados todavía'
                  : `Ruleta del sorteo de Papá Noel con ${candidates.length} participantes: ${candidates
                      .map((c) => c.name)
                      .join(', ')}`
              }
              className="w-full h-full overflow-visible select-none"
            >
              {/* Aro exterior cálido */}
              <circle
                cx={cx}
                cy={cy}
                r={radius + 14}
                fill="#EFE6D5"
                stroke="#D8C8A8"
                strokeWidth="4"
              />

              <g
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transformOrigin: `${cx}px ${cy}px`,
                  transition: isSpinning
                    ? 'transform 4600ms cubic-bezier(0.12, 0.8, 0.16, 1)'
                    : 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {candidates.length === 0 ? (
                  <>
                    {[0, 1, 2, 3, 4, 5].map((idx) => {
                      const start = idx * 60 - 30;
                      const end = idx * 60 + 30;
                      return (
                        <path
                          key={idx}
                          d={buildSlicePath(cx, cy, radius, start, end)}
                          fill={idx % 2 === 0 ? '#F3EFE6' : '#E8F3ED'}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                      );
                    })}
                  </>
                ) : candidates.length === 1 ? (
                  <g>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={radius}
                      fill={SLICE_PALETTE[0].fill}
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />
                    <text
                      x={cx}
                      y={cy - radius * 0.48}
                      fill={SLICE_PALETTE[0].text}
                      fontSize="20"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="notranslate"
                    >
                      {candidates[0].name.slice(0, 16)}
                    </text>
                  </g>
                ) : (
                  candidates.map((member, idx) => {
                    const centerDeg = idx * sliceAngle;
                    const startDeg = centerDeg - sliceAngle / 2;
                    const endDeg = centerDeg + sliceAngle / 2;
                    const color = sliceColors[idx];
                    const pin = polarToCartesian(cx, cy, radius + 7, startDeg);
                    const fontSize =
                      candidates.length >= 8
                        ? 13
                        : candidates.length >= 6
                        ? 14
                        : candidates.length >= 4
                        ? 16
                        : 18;
                    const displayName =
                      member.name.length > 13
                        ? `${member.name.slice(0, 12)}…`
                        : member.name;

                    return (
                      <g key={member.id}>
                        <path
                          d={buildSlicePath(cx, cy, radius, startDeg, endDeg)}
                          fill={color.fill}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                        <circle
                          cx={pin.x}
                          cy={pin.y}
                          r="4"
                          fill="#B46916"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                        <text
                          x={cx + radius * 0.57}
                          y={cy}
                          fill={color.text}
                          fontSize={fontSize}
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="central"
                          transform={`rotate(${centerDeg - 90} ${cx} ${cy})`}
                          className="notranslate"
                        >
                          {displayName}
                        </text>
                      </g>
                    );
                  })
                )}
              </g>

              {/* Centro de la ruleta */}
              <circle
                cx={cx}
                cy={cy}
                r="34"
                fill="#FFFFFF"
                stroke="#D8C8A8"
                strokeWidth="4"
              />
              <circle cx={cx} cy={cy} r="24" fill="#2D6A4F" />
              <text
                x={cx}
                y={cy}
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
              >
                NIDO
              </text>
            </svg>
          </div>

          {/* Botón principal Girar ruleta */}
          <div className="w-full max-w-[340px] space-y-2 text-center">
            <button
              type="button"
              onClick={handleSpinWheel}
              disabled={candidates.length < 2 || isSpinning || Boolean(displayWinner)}
              className="nido-btn w-full min-h-[56px] px-6 py-3 rounded-2xl bg-[#B42318] hover:bg-[#931C13] text-white font-bold text-lg flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
            >
              <TreePine className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>
                {isSpinning
                  ? 'Girando la ruleta...'
                  : displayWinner
                  ? 'Sorteo completado'
                  : 'Girar ruleta'}
              </span>
            </button>

            {candidates.length < 2 && !displayWinner && (
              <p className="text-sm font-medium text-[#4B5853]">
                {candidates.length === 0
                  ? 'Todavía no hay postulados. Sumate arriba para empezar.'
                  : 'Falta al menos 1 postulado más para habilitar la ruleta.'}
              </p>
            )}

            {isSpinning && pendingWinnerId && (
              <p className="text-sm font-semibold text-[#9A5B13]">
                Buscando a nuestro Papá Noel...
              </p>
            )}
          </div>
        </div>

        {/* Columna Postulados en tiempo real */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="nido-subtitle text-xl font-bold text-[#1C2522]">
              Integrantes postulados ({candidates.length})
            </h3>
            <span className="text-sm font-semibold text-[#4B5853]">
              En vivo
            </span>
          </div>

          {candidates.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] p-5 text-center space-y-2">
              <p className="text-base font-semibold text-[#1C2522]">
                Nadie se postuló todavía
              </p>
              <p className="text-sm text-[#4B5853]">
                Cada integrante que quiera participar puede tocar «Postularme para ser Papá Noel» desde su celular.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {candidates.map((member, index) => {
                const isWinner = displayWinner?.id === member.id;
                const sliceColor = sliceColors[index] || SLICE_PALETTE[0];
                return (
                  <div
                    key={member.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                      isWinner
                        ? 'border-[#E6B87A] bg-[#FEF4E6]'
                        : 'border-[#E6E1D6] bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar member={member} size="sm" />
                      <div className="min-w-0">
                        <p
                          translate="no"
                          className="text-base font-bold text-[#1C2522] truncate notranslate"
                        >
                          {member.name}
                          {member.id === activeMember.id ? ' (Vos)' : ''}
                        </p>
                        <p className="text-xs font-medium text-[#4B5853] truncate">
                          {member.relation}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isWinner ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9A5B13]">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Papá Noel</span>
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: sliceColor.fill }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {displayWinner && (
            <p className="text-sm text-[#4B5853]">
              ¿Querés hacer otro sorteo o sumar más participantes? Tocá «Reiniciar sorteo» para volver a habilitar la ruleta.
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="¿Reiniciar el sorteo de Papá Noel?"
        description="Se borrará el ganador actual en todos los celulares de la familia para que puedan volver a girar la ruleta o cambiar los postulados."
        confirmLabel="Sí, reiniciar sorteo"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          await onResetDraw();
          setConfirmResetOpen(false);
        }}
      />
    </section>
  );
}
