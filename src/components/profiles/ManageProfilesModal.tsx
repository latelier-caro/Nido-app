import { Check, ImagePlus, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { MEMBER_COLORS } from '../../data/seedData';
import type { FamilyMember, MemberColorKey, MemberRole } from '../../types/family';
import {
  AVATAR_PRESETS,
  PresetAvatarSvg,
  compressGalleryImage,
} from '../common/AvatarPresets';
import { ConfirmDialog, MemberAvatar } from '../common/UIPrimitives';

interface ManageProfilesModalProps {
  open: boolean;
  initialMode: 'list' | 'add';
  members: FamilyMember[];
  onSaveMember: (member: Omit<FamilyMember, 'familyId'>) => Promise<void>;
  onDeleteMember: (memberId: string) => Promise<void>;
  onClose: () => void;
}

export function ManageProfilesModal({
  open,
  initialMode,
  members,
  onSaveMember,
  onDeleteMember,
  onClose,
}: ManageProfilesModalProps) {
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [isAdding, setIsAdding] = useState(initialMode === 'add');
  const [confirmDelete, setConfirmDelete] = useState<FamilyMember | null>(null);

  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [role, setRole] = useState<MemberRole>('admin');
  const [color, setColor] = useState<MemberColorKey>('sage');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [largeView, setLargeView] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinCode, setPinCode] = useState('1234');
  const [birthDate, setBirthDate] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setEditingMember(null);
    setConfirmDelete(null);
    setFormError(null);
    setUploadingPhoto(false);
    setSaving(false);

    if (initialMode === 'add') {
      setIsAdding(true);
      setName('');
      setRelation('');
      setRole('admin');
      setColor('sage');
      setAvatarUrl(undefined);
      setLargeView(false);
      setPinEnabled(false);
      setPinCode('1234');
      setBirthDate('');
    } else {
      setIsAdding(false);
    }
  }, [open, initialMode]);

  if (!open) return null;

  function openFormForNew() {
    setEditingMember(null);
    setIsAdding(true);
    setName('');
    setRelation('');
    setRole('admin');
    setColor('sage');
    setAvatarUrl(undefined);
    setLargeView(false);
    setPinEnabled(false);
    setPinCode('1234');
    setBirthDate('');
    setFormError(null);
  }

  function openFormForEdit(member: FamilyMember) {
    setEditingMember(member);
    setIsAdding(false);
    setName(member.name);
    setRelation(member.relation);
    setRole(member.role);
    setColor(member.color);
    setAvatarUrl(member.avatarUrl);
    setLargeView(member.largeView);
    setPinEnabled(member.pinEnabled);
    setPinCode(member.pinCode || '1234');
    setBirthDate(member.birthDate || '');
    setFormError(null);
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFormError(null);
    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressGalleryImage(file);
      if (compressedDataUrl.length > 75000) {
        setFormError(
          'La foto resultó demasiado pesada. Probá con otra imagen o elegí un avatar.'
        );
        return;
      }
      setAvatarUrl(compressedDataUrl);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar esa foto. Intentá con otra imagen.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  const showForm = isAdding || editingMember !== null;

  function formatMemberName(raw: string): string {
    return raw
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const formattedName = formatMemberName(name);
    if (!formattedName) {
      setFormError('Por favor escribí el nombre del integrante.');
      return;
    }

    if (role === 'admin' && pinEnabled && !/^\d{4}$/.test(pinCode)) {
      setFormError('El PIN debe tener exactamente 4 números.');
      return;
    }

    const payload: Omit<FamilyMember, 'familyId'> = {
      id: editingMember ? editingMember.id : `m-${Date.now()}`,
      name: formattedName,
      relation: relation.trim() || (role === 'admin' ? 'Adulto' : 'Hijo/a'),
      role,
      avatarUrl: avatarUrl || undefined,
      color,
      largeView,
      pinEnabled: role === 'admin' ? pinEnabled : false,
      pinCode: role === 'admin' && pinEnabled ? pinCode : '0000',
      birthDate: birthDate || undefined,
    };

    setSaving(true);
    try {
      await onSaveMember(payload);
      setEditingMember(null);
      setIsAdding(false);
      if (initialMode === 'add') {
        onClose();
      }
    } catch {
      setFormError('No pudimos guardar el perfil en este momento. Intentá de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-profiles-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-8 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E1D6]">
          <h2 id="manage-profiles-title" className="text-2xl font-bold text-[#1C2522]">
            {showForm
              ? editingMember
                ? `Editar perfil de ${editingMember.name}`
                : 'Agregar integrante de la familia'
              : 'Administrar perfiles familiares'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#F3EFE6] hover:bg-[#E6E1D6] text-[#1C2522] font-semibold text-base flex items-center gap-1.5 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
            <span>Cerrar</span>
          </button>
        </div>

        {!showForm ? (
          <div className="mt-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={openFormForNew}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>Agregar integrante</span>
              </button>
            </div>

            <div className="divide-y divide-[#E6E1D6] border border-[#E6E1D6] rounded-2xl">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <MemberAvatar member={m} size="md" />
                    <div>
                      <p translate="no" className="text-lg font-bold text-[#1C2522] notranslate">{m.name}</p>
                      <p className="text-sm text-[#4B5853]">
                        {m.relation} · {m.role === 'admin' ? 'Adulto (Administrador)' : 'Menor / Juvenil'}
                        {m.largeView ? ' · Vista Grande' : ''}
                        {m.role === 'admin' && m.pinEnabled ? ' · Con PIN' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openFormForEdit(m)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(m)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Selector de foto de galería o avatar */}
            <div className="p-4 sm:p-5 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <MemberAvatar
                    member={{
                      id: editingMember?.id || 'preview',
                      familyId: editingMember?.familyId || 'preview',
                      name: name.trim() || 'Nuevo perfil',
                      relation: relation.trim() || 'Familia',
                      role,
                      avatarUrl,
                      color,
                      largeView,
                      pinEnabled,
                      pinCode,
                    }}
                    size="lg"
                  />
                  <div>
                    <p className="text-base font-bold text-[#1C2522]">
                      Foto o avatar del perfil
                    </p>
                    <p className="text-sm text-[#4B5853]">
                      {avatarUrl?.startsWith('data:image/')
                        ? 'Foto elegida de tu galería'
                        : avatarUrl?.startsWith('preset:')
                        ? 'Avatar ilustrado seleccionado'
                        : avatarUrl
                        ? 'Foto seleccionada'
                        : 'Se mostrarán sus iniciales'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    aria-label="Subir foto desde la galería"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] disabled:opacity-60 text-white font-semibold text-sm flex items-center gap-2 transition-colors"
                  >
                    <ImagePlus className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {uploadingPhoto ? 'Procesando foto...' : 'Elegir foto de la galería'}
                    </span>
                  </button>

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl(undefined)}
                      className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Usar iniciales</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#1C2522] mb-2.5">
                  O tocá un avatar para elegirlo:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = avatarUrl === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAvatarUrl(preset.id)}
                        className={`min-h-[76px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                          selected
                            ? 'border-[#2D6A4F] bg-[#E8F3ED] ring-2 ring-[#2D6A4F]/30'
                            : 'border-[#E6E1D6] bg-white hover:border-[#2D6A4F]/50 hover:bg-[#FAFDFB]'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E6E1D6] shrink-0 bg-[#F3EFE6]">
                          {preset.type === 'photo' && preset.src ? (
                            <img
                              src={preset.src}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <PresetAvatarSvg presetId={preset.id} />
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#1C2522] text-center leading-tight">
                          {preset.label.replace(/^Avatar\s+/i, '').replace(/^Retrato\s+/i, '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div translate="no" className="notranslate">
                <label
                  htmlFor="member-name"
                  className="block text-base font-semibold text-[#1C2522] mb-2"
                >
                  Nombre
                </label>
                <input
                  id="member-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  translate="no"
                  placeholder="Ej. Abuelo Carlos"
                  className="w-full min-h-[50px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522] notranslate"
                />
                {name.trim() && (
                  <p className="mt-1.5 text-xs text-[#4B5853]">
                    Se guardará exactamente como:{' '}
                    <strong translate="no" className="text-[#1C2522] notranslate">
                      {formatMemberName(name)}
                    </strong>
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="member-relation"
                  className="block text-base font-semibold text-[#1C2522] mb-2"
                >
                  Parentesco o rol en casa
                </label>
                <input
                  id="member-relation"
                  type="text"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  translate="no"
                  placeholder="Ej. Mamá, Abuelo, Hija"
                  className="w-full min-h-[50px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522] notranslate"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-2">
                  Nivel de permisos
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`min-h-[50px] px-3 py-2 rounded-2xl border font-semibold text-sm transition-colors ${
                      role === 'admin'
                        ? 'border-[#2D6A4F] bg-[#E8F3ED] text-[#1E4B37]'
                        : 'border-[#D4CEC2] bg-[#FBF9F5] text-[#4B5853]'
                    }`}
                  >
                    Adulto (Admin)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRole('child');
                      setPinEnabled(false);
                    }}
                    className={`min-h-[50px] px-3 py-2 rounded-2xl border font-semibold text-sm transition-colors ${
                      role === 'child'
                        ? 'border-[#2B5B84] bg-[#EBF3FA] text-[#1D4363]'
                        : 'border-[#D4CEC2] bg-[#FBF9F5] text-[#4B5853]'
                    }`}
                  >
                    Menor / Juvenil
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="member-birthdate"
                  className="block text-base font-semibold text-[#1C2522] mb-2"
                >
                  Fecha de cumpleaños (opcional)
                </label>
                <input
                  id="member-birthdate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full min-h-[50px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522]"
                />
              </div>
            </div>

            <div>
              <span className="block text-base font-semibold text-[#1C2522] mb-2">
                Color identificador en calendario
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(MEMBER_COLORS) as MemberColorKey[]).map((key) => {
                  const cfg = MEMBER_COLORS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setColor(key)}
                      className={`min-h-[44px] px-4 py-2 rounded-2xl border font-semibold text-sm flex items-center gap-2 ${
                        color === key
                          ? 'border-[#1C2522] bg-white ring-2 ring-[#1C2522]/20'
                          : 'border-[#D4CEC2] bg-[#FBF9F5]'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full ${cfg.dot}`} aria-hidden="true" />
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] cursor-pointer">
                <div>
                  <p className="text-base font-bold text-[#1C2522]">
                    Modo Lectura Grande / Vista Simple
                  </p>
                  <p className="text-sm text-[#4B5853]">
                    Letras más grandes, botones amplios y tarjetas más espaciadas.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={largeView}
                  onChange={(e) => setLargeView(e.target.checked)}
                  className="w-6 h-6 accent-[#2D6A4F] shrink-0"
                />
              </label>

              {role === 'admin' && (
                <div className="p-4 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] space-y-3">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <p className="text-base font-bold text-[#1C2522]">
                        Pedir PIN de 4 números al entrar
                      </p>
                      <p className="text-sm text-[#4B5853]">
                        Protege este perfil adulto. Podés desactivarlo para entrar directo.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={pinEnabled}
                      onChange={(e) => setPinEnabled(e.target.checked)}
                      className="w-6 h-6 accent-[#2D6A4F] shrink-0"
                    />
                  </label>

                  {pinEnabled && (
                    <div>
                      <label
                        htmlFor="member-pin"
                        className="block text-sm font-semibold text-[#1C2522] mb-1.5"
                      >
                        PIN de 4 dígitos
                      </label>
                      <input
                        id="member-pin"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={pinCode}
                        onChange={(e) =>
                          setPinCode(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="Ej. 1234"
                        className="w-40 min-h-[48px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-white text-xl font-bold tracking-widest tabular-nums text-[#1C2522]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="p-3.5 rounded-2xl bg-[#FEF3F2] border border-[#F5C2BE] text-[#B42318] text-base font-medium"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (initialMode === 'add') {
                    onClose();
                  } else {
                    setEditingMember(null);
                    setIsAdding(false);
                  }
                }}
                className="min-h-[48px] px-5 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" aria-hidden="true" />
                <span>{saving ? 'Guardando...' : 'Guardar perfil'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`¿Eliminar el perfil de ${confirmDelete?.name}?`}
        description="Esta acción quitará a este integrante de la pantalla de inicio de la familia."
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await onDeleteMember(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
}
