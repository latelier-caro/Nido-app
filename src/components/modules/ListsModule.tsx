import {
  ArrowRight,
  Award,
  CheckSquare,
  Gift,
  Plus,
  ShoppingBasket,
  Square,
  Trash2,
  TreePine,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  FamilyMember,
  GiftItem,
  GiftStatus,
  SantaDrawState,
  ShoppingItem,
} from '../../types/family';
import { formatCurrencyARS } from '../../utils/dateUtils';
import { ConfirmDialog, MemberAvatar } from '../common/UIPrimitives';
import { SantaRaffleCard } from './SantaRaffleCard';

export type ListsSubTab = 'super' | 'navidad' | 'papanoel' | 'regalos';

interface ListsModuleProps {
  members: FamilyMember[];
  shoppingList: ShoppingItem[];
  giftList: GiftItem[];
  santaDraw: SantaDrawState | null;
  activeMember: FamilyMember;
  activeSubTab?: ListsSubTab;
  onChangeSubTab?: (tab: ListsSubTab) => void;
  onAddShoppingItem: (name: string, addedById: string) => Promise<void>;
  onToggleShoppingItem: (itemId: string) => Promise<void>;
  onDeleteShoppingItem: (itemId: string) => Promise<void>;
  onClearCheckedShopping: () => Promise<void>;
  onSaveGiftItem: (
    gift: Omit<GiftItem, 'id' | 'familyId'> & { id?: string }
  ) => Promise<void>;
  onDeleteGiftItem: (giftId: string) => Promise<void>;
  onToggleSantaCandidate: (memberId: string) => Promise<void>;
  onSaveSantaWinner: (candidateIds: string[], winnerId: string) => Promise<void>;
  onResetSantaDraw: () => Promise<void>;
}

const QUICK_GROCERIES = ['Leche', 'Pan', 'Frutas', 'Carne', 'Huevos', 'Agua'];

export function ListsModule({
  members,
  shoppingList,
  giftList,
  santaDraw,
  activeMember,
  activeSubTab,
  onChangeSubTab,
  onAddShoppingItem,
  onToggleShoppingItem,
  onDeleteShoppingItem,
  onClearCheckedShopping,
  onSaveGiftItem,
  onDeleteGiftItem,
  onToggleSantaCandidate,
  onSaveSantaWinner,
  onResetSantaDraw,
}: ListsModuleProps) {
  const isAdmin = activeMember.role === 'admin';
  const [internalSubTab, setInternalSubTab] = useState<ListsSubTab>('super');
  const subTab = activeSubTab ?? internalSubTab;
  const setSubTab = (next: ListsSubTab) => {
    setInternalSubTab(next);
    onChangeSubTab?.(next);
  };

  // Supermercado
  const [newProduct, setNewProduct] = useState('');
  const [confirmClearChecked, setConfirmClearChecked] = useState(false);

  // Navidad
  const [christmasFilterMemberId, setChristmasFilterMemberId] = useState<string>('all');
  const [christmasRecipientId, setChristmasRecipientId] = useState<string>(activeMember.id);
  const [christmasTitle, setChristmasTitle] = useState('');
  const [christmasNotes, setChristmasNotes] = useState('');
  const [christmasBudget, setChristmasBudget] = useState('');

  // Regalos
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>(
    members.find((m) => m.id !== activeMember.id)?.id || activeMember.id
  );
  const [giftFormOpen, setGiftFormOpen] = useState(false);
  const [confirmDeleteGift, setConfirmDeleteGift] = useState<GiftItem | null>(null);
  const [giftTitle, setGiftTitle] = useState('');
  const [giftOccasion, setGiftOccasion] = useState('Cumpleaños');
  const [giftBudget, setGiftBudget] = useState('');
  const [giftStatus, setGiftStatus] = useState<GiftStatus>('idea');

  const uncheckedItems = shoppingList.filter((i) => !i.checked);
  const checkedItems = shoppingList.filter((i) => i.checked);

  const christmasGifts = giftList.filter((g) =>
    g.occasion.trim().toLowerCase().includes('navidad')
  );
  const visibleChristmasGifts =
    christmasFilterMemberId === 'all'
      ? christmasGifts
      : christmasGifts.filter((g) => g.recipientId === christmasFilterMemberId);

  const selectedRecipient =
    members.find((m) => m.id === selectedRecipientId) || members[0];
  const viewingOwnGifts = selectedRecipient?.id === activeMember.id;
  const recipientGifts = giftList.filter(
    (g) => g.recipientId === selectedRecipient?.id
  );

  const getMember = (id?: string | null) => members.find((m) => m.id === id) || null;

  async function handleAddGrocerySubmit(e: FormEvent) {
    e.preventDefault();
    if (!newProduct.trim()) return;
    await onAddShoppingItem(newProduct, activeMember.id);
    setNewProduct('');
  }

  async function handleAddChristmasSubmit(e: FormEvent) {
    e.preventDefault();
    if (!christmasTitle.trim()) return;

    const targetId =
      members.find((m) => m.id === christmasRecipientId)?.id || activeMember.id;
    const isForSelf = targetId === activeMember.id;
    const numericBudget = Number(christmasBudget);

    await onSaveGiftItem({
      recipientId: targetId,
      title: christmasTitle.trim(),
      occasion: 'Navidad',
      notes: christmasNotes.trim() || undefined,
      budget:
        isAdmin && !isForSelf && !Number.isNaN(numericBudget) && numericBudget > 0
          ? numericBudget
          : undefined,
      status: 'idea',
      buyerId: null,
      addedById: activeMember.id,
    });
    setChristmasTitle('');
    setChristmasNotes('');
    setChristmasBudget('');
  }

  async function handleAddGiftSubmit(e: FormEvent) {
    e.preventDefault();
    if (!giftTitle.trim() || !selectedRecipient) return;

    const numericBudget = Number(giftBudget);
    await onSaveGiftItem({
      recipientId: selectedRecipient.id,
      title: giftTitle.trim(),
      occasion: giftOccasion.trim() || 'Regalo',
      budget: isAdmin && !Number.isNaN(numericBudget) && numericBudget > 0 ? numericBudget : undefined,
      status: isAdmin && !viewingOwnGifts ? giftStatus : 'idea',
      buyerId: null,
      addedById: activeMember.id,
    });
    setGiftTitle('');
    setGiftBudget('');
    setGiftStatus('idea');
    setGiftFormOpen(false);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522]">
            Listas Simples
          </h1>
          <p className="nido-body text-base text-[#4B5853] mt-1">
            Supermercado, sugerencias de Navidad y regalos familiares.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 p-1.5 bg-[#F3EFE6] rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('super')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors ${
              subTab === 'super'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <ShoppingBasket className="w-5 h-5" aria-hidden="true" />
            <span>Supermercado</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('navidad')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'navidad'
                ? 'bg-white text-[#1E4B37] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <TreePine className="w-5 h-5 text-[#2D6A4F]" aria-hidden="true" />
            <span>Navidad</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('papanoel')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'papanoel'
                ? 'bg-white text-[#B42318] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <Award className="w-5 h-5 text-[#B42318]" aria-hidden="true" />
            <span>Papá Noel</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('regalos')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'regalos'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <Gift className="w-5 h-5" aria-hidden="true" />
            <span>Regalos</span>
          </button>
        </div>
      </div>

      {subTab === 'super' ? (
        <div className="space-y-6">
          {/* Agregar producto + sugerencias rápidas */}
          <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-5">
            <form
              onSubmit={handleAddGrocerySubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <label htmlFor="grocery-input" className="sr-only">
                Escribir producto para el supermercado
              </label>
              <input
                id="grocery-input"
                type="text"
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
                placeholder="Escribir producto... (ej. Aceite de oliva)"
                className="flex-1 min-h-[56px] px-5 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] focus:bg-white text-lg text-[#1C2522]"
              />
              <button
                type="submit"
                className="nido-btn min-h-[56px] px-7 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-bold text-lg flex items-center justify-center gap-2 shrink-0"
              >
                <Plus className="w-6 h-6" aria-hidden="true" />
                <span>Agregar</span>
              </button>
            </form>

            <div>
              <p className="nido-meta text-sm font-semibold text-[#4B5853] mb-2.5">
                Agregar rápido con un toque:
              </p>
              <div className="flex flex-wrap gap-2.5">
                {QUICK_GROCERIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onAddShoppingItem(item, activeMember.id)}
                    className="min-h-[46px] px-4 py-2 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#E8F3ED] hover:border-[#2D6A4F] text-[#1C2522] font-semibold text-base flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Lista por comprar */}
          <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
                Falta comprar ({uncheckedItems.length})
              </h2>
            </div>

            {uncheckedItems.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853] py-4">
                ¡No falta nada por comprar! Agregá arriba lo que necesites.
              </p>
            ) : (
              <div className="space-y-3">
                {uncheckedItems.map((item) => {
                  const who = getMember(item.addedById);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] hover:bg-[#F3EFE6] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleShoppingItem(item.id)}
                        className="flex-1 min-h-[48px] text-left flex items-center gap-4"
                      >
                        <Square
                          className="w-7 h-7 text-[#2D6A4F] shrink-0"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="nido-body text-lg sm:text-xl font-bold text-[#1C2522]">
                            {item.name}
                          </p>
                          {who && (
                            <p className="nido-meta text-sm text-[#4B5853]">
                              Agregado por {who.name}
                            </p>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteShoppingItem(item.id)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-white hover:bg-[#FEF3F2] hover:text-[#B42318] text-[#4B5853] font-semibold text-sm flex items-center gap-1.5 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Ya comprados al final */}
            {checkedItems.length > 0 && (
              <div className="pt-6 mt-6 border-t border-[#E6E1D6] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="nido-subtitle text-lg font-bold text-[#4B5853]">
                    Ya en el carrito ({checkedItems.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setConfirmClearChecked(true)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#FEF3F2] hover:text-[#B42318] text-[#4B5853] font-semibold text-sm flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Limpiar comprados</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {checkedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl border border-[#EFECE4] bg-[#FBF9F5]/70"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleShoppingItem(item.id)}
                        className="flex-1 min-h-[44px] text-left flex items-center gap-4"
                      >
                        <CheckSquare
                          className="w-7 h-7 text-[#2D6A4F] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="nido-body text-lg font-semibold line-through text-[#4B5853]">
                          {item.name}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteShoppingItem(item.id)}
                        className="min-h-[44px] px-3 py-2 rounded-xl text-[#4B5853] hover:text-[#B42318] font-semibold text-sm flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : subTab === 'papanoel' ? (
        <SantaRaffleCard
          members={members}
          activeMember={activeMember}
          santaDraw={santaDraw}
          onToggleCandidate={onToggleSantaCandidate}
          onSaveWinner={onSaveSantaWinner}
          onResetDraw={onResetSantaDraw}
        />
      ) : subTab === 'navidad' ? (
        /* Sub-módulo Lista de Navidad */
        <div className="space-y-6">
          {/* Acceso directo al Sorteo de Papá Noel */}
          <section className="nido-card bg-[#FEF4E6] rounded-3xl border border-[#E6B87A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#B42318] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="nido-subtitle text-xl font-bold text-[#5E3507]">
                  Sorteo de Papá Noel
                </h2>
                <p className="nido-body text-sm sm:text-base text-[#7C460B]">
                  {santaDraw?.winnerId && getMember(santaDraw.winnerId)
                    ? `¡${getMember(santaDraw.winnerId)?.name} será Papá Noel esta Navidad ${santaDraw.year}!`
                    : `${
                        (santaDraw?.candidateIds || []).filter((id) =>
                          members.some((m) => m.id === id)
                        ).length
                      } integrantes postulados · Postulate y girá la ruleta familiar.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('papanoel')}
              className="nido-btn min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#B42318] hover:bg-[#931C13] text-white font-semibold text-base flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Ir a la ruleta</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </section>

          {/* Formulario directo para sumar sugerencias de Navidad */}
          <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
                <TreePine className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
                  Sugerencias de regalos de Navidad
                </h2>
                <p className="nido-body text-base text-[#4B5853] mt-0.5">
                  Sumá ideas de regalo para vos o para otro integrante de la familia. Si alguien ya compró tu regalo, quedará oculto como sorpresa.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddChristmasSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="christmas-recipient"
                    className="block text-base font-semibold text-[#1C2522] mb-1.5"
                  >
                    ¿Para quién es la sugerencia?
                  </label>
                  <select
                    id="christmas-recipient"
                    value={christmasRecipientId}
                    onChange={(e) => setChristmasRecipientId(e.target.value)}
                    className="w-full min-h-[54px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] focus:bg-white text-base font-semibold text-[#1C2522]"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        Para {m.name} ({m.relation})
                        {m.id === activeMember.id ? ' — Yo' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="christmas-title"
                    className="block text-base font-semibold text-[#1C2522] mb-1.5"
                  >
                    ¿Qué regalo sugerís?
                  </label>
                  <input
                    id="christmas-title"
                    type="text"
                    required
                    value={christmasTitle}
                    onChange={(e) => setChristmasTitle(e.target.value)}
                    placeholder="Ej. Pantuflas abrigadas, libro o juego de mesa"
                    className="w-full min-h-[54px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] focus:bg-white text-base text-[#1C2522]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="christmas-notes"
                    className="block text-base font-semibold text-[#1C2522] mb-1.5"
                  >
                    Detalle, talle o color (opcional)
                  </label>
                  <input
                    id="christmas-notes"
                    type="text"
                    value={christmasNotes}
                    onChange={(e) => setChristmasNotes(e.target.value)}
                    placeholder="Ej. Talle M, color verde, o dónde conseguirlo"
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] focus:bg-white text-base text-[#1C2522]"
                  />
                </div>

                {isAdmin && christmasRecipientId !== activeMember.id && (
                  <div>
                    <label
                      htmlFor="christmas-budget"
                      className="block text-base font-semibold text-[#1C2522] mb-1.5"
                    >
                      Presupuesto aproximado (opcional)
                    </label>
                    <input
                      id="christmas-budget"
                      type="number"
                      min="0"
                      value={christmasBudget}
                      onChange={(e) => setChristmasBudget(e.target.value)}
                      placeholder="Ej. 25000"
                      className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] focus:bg-white text-base text-[#1C2522]"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="nido-btn min-h-[54px] px-6 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-bold text-base flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>Agregar sugerencia de Navidad</span>
                </button>
              </div>
            </form>
          </section>

          {/* Filtro por integrante */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setChristmasFilterMemberId('all')}
              className={`min-h-[50px] px-4 py-2 rounded-2xl border font-semibold text-base flex items-center gap-2 transition-colors ${
                christmasFilterMemberId === 'all'
                  ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                  : 'bg-white border-[#D4CEC2] text-[#1C2522] hover:bg-[#F3EFE6]'
              }`}
            >
              <TreePine className="w-5 h-5" aria-hidden="true" />
              <span>Toda la familia ({christmasGifts.length})</span>
            </button>

            {members.map((m) => {
              const selected = christmasFilterMemberId === m.id;
              const count = christmasGifts.filter((g) => g.recipientId === m.id).length;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setChristmasFilterMemberId(m.id);
                    setChristmasRecipientId(m.id);
                  }}
                  className={`min-h-[50px] pl-2.5 pr-4 py-2 rounded-2xl border font-semibold text-base flex items-center gap-2.5 transition-colors ${
                    selected
                      ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                      : 'bg-white border-[#D4CEC2] text-[#1C2522] hover:bg-[#F3EFE6]'
                  }`}
                >
                  <MemberAvatar member={m} size="sm" />
                  <span>
                    Para {m.name} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Lista de sugerencias de Navidad */}
          <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-5">
            <h3 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
              {christmasFilterMemberId === 'all'
                ? `Lista de Navidad familiar (${visibleChristmasGifts.length})`
                : `Sugerencias de Navidad para ${
                    getMember(christmasFilterMemberId)?.name || 'Integrante'
                  } (${visibleChristmasGifts.length})`}
            </h3>

            {visibleChristmasGifts.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853] py-6 text-center">
                Todavía no hay sugerencias de Navidad cargadas aquí. ¡Agregá la primera arriba!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleChristmasGifts.map((gift) => {
                  const recipient = getMember(gift.recipientId);
                  const addedBy = getMember(gift.addedById);
                  const isOwnGift = gift.recipientId === activeMember.id;
                  const isHiddenSurprise = isOwnGift && gift.status === 'comprado';

                  if (isHiddenSurprise) {
                    return (
                      <article
                        key={gift.id}
                        className="p-5 rounded-2xl border border-[#E6B87A] bg-[#FEF4E6] flex items-center gap-4"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-white text-[#9A5B13] flex items-center justify-center shrink-0">
                          <Gift className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-lg font-bold text-[#5E3507]">
                            Sorpresa de Navidad preparada
                          </p>
                          <p className="text-sm font-medium text-[#7C460B]">
                            Para {recipient?.name || activeMember.name} · ¡Alguien ya tiene listo este regalo!
                          </p>
                        </div>
                      </article>
                    );
                  }

                  const canToggleBought = isAdmin && !isOwnGift;
                  const canDelete =
                    (isAdmin && !isOwnGift) ||
                    (gift.addedById === activeMember.id && gift.status === 'idea');

                  return (
                    <article
                      key={gift.id}
                      className="p-5 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <MemberAvatar member={recipient} size="sm" />
                            <span className="text-sm font-bold text-[#1C2522]">
                              Para {recipient?.name || 'Familia'}
                            </span>
                          </div>
                          {isAdmin && !isOwnGift && (
                            <span
                              className={`text-sm font-bold ${
                                gift.status === 'comprado'
                                  ? 'text-[#1E4B37]'
                                  : 'text-[#2B5B84]'
                              }`}
                            >
                              {gift.status === 'comprado' ? 'Comprado' : 'Sugerencia'}
                            </span>
                          )}
                        </div>

                        <h4 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                          {gift.title}
                        </h4>

                        {gift.notes && (
                          <p className="nido-body text-base text-[#4B5853]">
                            {gift.notes}
                          </p>
                        )}

                        {addedBy && (
                          <p className="nido-meta text-sm text-[#4B5853]">
                            Sugerido por {addedBy.name}
                          </p>
                        )}

                        {isAdmin && !isOwnGift && typeof gift.budget === 'number' && (
                          <p className="text-base font-bold text-[#2D6A4F] tabular-nums">
                            Presupuesto estimado: {formatCurrencyARS(gift.budget)}
                          </p>
                        )}

                        {isAdmin && !isOwnGift && gift.status === 'comprado' && (
                          <p className="text-sm font-medium text-[#1E4B37]">
                            Estado: Comprado / Reservado
                          </p>
                        )}
                      </div>

                      {(canToggleBought || canDelete) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E6E1D6]">
                          {canToggleBought ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSaveGiftItem({
                                  ...gift,
                                  status: gift.status === 'comprado' ? 'idea' : 'comprado',
                                  buyerId: null,
                                })
                              }
                              className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm transition-colors ${
                                gift.status === 'comprado'
                                  ? 'bg-[#E8F3ED] text-[#1E4B37] border border-[#2D6A4F]'
                                  : 'bg-[#2D6A4F] text-white hover:bg-[#23543E]'
                              }`}
                            >
                              {gift.status === 'comprado'
                                ? 'Ya comprado (Cambiar)'
                                : 'Marcar como comprado'}
                            </button>
                          ) : (
                            <span />
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGift(gift)}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Sub-módulo Regalos */
        <div className="space-y-6">
          {/* Selector por integrante */}
          <div className="flex flex-wrap gap-2.5">
            {members.map((m) => {
              const selected = selectedRecipient?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedRecipientId(m.id)}
                  className={`min-h-[52px] pl-2.5 pr-4 py-2 rounded-2xl border font-semibold text-base flex items-center gap-2.5 transition-colors ${
                    selected
                      ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                      : 'bg-white border-[#D4CEC2] text-[#1C2522] hover:bg-[#F3EFE6]'
                  }`}
                >
                  <MemberAvatar member={m} size="sm" />
                  <span>
                    Para {m.name}
                    {m.id === activeMember.id ? ' (Mi lista)' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
                  {viewingOwnGifts
                    ? `Mis deseos de regalo (${selectedRecipient?.name})`
                    : `Regalos para ${selectedRecipient?.name}`}
                </h2>
                <p className="nido-meta text-sm text-[#4B5853] mt-0.5">
                  {viewingOwnGifts
                    ? 'Si alguien ya compró una sorpresa para vos, permanecerá oculta.'
                    : isAdmin
                    ? 'Podés ver presupuestos y marcar qué regalos ya están comprados.'
                    : 'Ideas de regalos para compartir en familia.'}
                </p>
              </div>

              {(isAdmin || viewingOwnGifts) && (
                <button
                  type="button"
                  onClick={() => setGiftFormOpen(true)}
                  className="nido-btn min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>{viewingOwnGifts ? 'Agregar deseo' : 'Agregar idea de regalo'}</span>
                </button>
              )}
            </div>

            {recipientGifts.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853] py-6 text-center">
                Todavía no hay ideas de regalo para {selectedRecipient?.name}.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recipientGifts.map((gift) => {
                  // Si el usuario entra a su propio perfil, los regalos comprados para él quedan ocultos como "Sorpresa"
                  const isHiddenSurprise =
                    viewingOwnGifts && gift.status === 'comprado';

                  if (isHiddenSurprise) {
                    return (
                      <article
                        key={gift.id}
                        className="p-5 rounded-2xl border border-[#E6B87A] bg-[#FEF4E6] flex items-center gap-4"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-white text-[#9A5B13] flex items-center justify-center shrink-0">
                          <Gift className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-lg font-bold text-[#5E3507]">
                            Sorpresa preparada
                          </p>
                          <p className="text-sm font-medium text-[#7C460B]">
                            Ocasión: {gift.occasion} · ¡Alguien ya lo tiene listo para vos!
                          </p>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={gift.id}
                      className="p-5 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#4B5853]">
                          <span>{gift.occasion}</span>
                          {isAdmin && !viewingOwnGifts && (
                            <span
                              className={
                                gift.status === 'comprado'
                                  ? 'text-[#1E4B37] font-bold'
                                  : 'text-[#2B5B84]'
                              }
                            >
                              {gift.status === 'comprado' ? 'Comprado' : 'Idea'}
                            </span>
                          )}
                        </div>
                        <h3 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                          {gift.title}
                        </h3>
                        {gift.notes && (
                          <p className="nido-body text-base text-[#4B5853]">
                            {gift.notes}
                          </p>
                        )}
                        {isAdmin && typeof gift.budget === 'number' && (
                          <p className="text-base font-bold text-[#2D6A4F] tabular-nums">
                            Presupuesto estimado: {formatCurrencyARS(gift.budget)}
                          </p>
                        )}
                        {isAdmin && !viewingOwnGifts && gift.status === 'comprado' && (
                          <p className="text-sm font-medium text-[#1E4B37]">
                            Estado: Comprado / Reservado
                          </p>
                        )}
                      </div>

                      {isAdmin && !viewingOwnGifts && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E6E1D6]">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveGiftItem({
                                ...gift,
                                status: gift.status === 'comprado' ? 'idea' : 'comprado',
                                buyerId: null,
                              })
                            }
                            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm transition-colors ${
                              gift.status === 'comprado'
                                ? 'bg-[#E8F3ED] text-[#1E4B37] border border-[#2D6A4F]'
                                : 'bg-[#2D6A4F] text-white hover:bg-[#23543E]'
                            }`}
                          >
                            {gift.status === 'comprado'
                              ? 'Ya comprado (Cambiar)'
                              : 'Marcar como comprado'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGift(gift)}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modal Agregar Regalo */}
      {giftFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gift-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D6]">
              <h2 id="gift-form-title" className="text-2xl font-bold text-[#1C2522]">
                {viewingOwnGifts
                  ? 'Agregar deseo a mi lista'
                  : `Nuevo regalo para ${selectedRecipient?.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setGiftFormOpen(false)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar</span>
              </button>
            </div>

            <form onSubmit={handleAddGiftSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  ¿Qué regalo te gustaría agregar?
                </label>
                <input
                  type="text"
                  required
                  value={giftTitle}
                  onChange={(e) => setGiftTitle(e.target.value)}
                  placeholder="Ej. Campera abrigada o juego de mesa"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Ocasión
                </label>
                <input
                  type="text"
                  value={giftOccasion}
                  onChange={(e) => setGiftOccasion(e.target.value)}
                  placeholder="Ej. Cumpleaños, Navidad"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              {isAdmin && !viewingOwnGifts && (
                <>
                  <div>
                    <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                      Presupuesto aproximado (opcional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={giftBudget}
                      onChange={(e) => setGiftBudget(e.target.value)}
                      placeholder="Ej. 25000"
                      className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                    />
                  </div>
                  <div>
                    <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                      Estado
                    </label>
                    <select
                      value={giftStatus}
                      onChange={(e) => setGiftStatus(e.target.value as GiftStatus)}
                      className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                    >
                      <option value="idea">Idea</option>
                      <option value="comprado">Ya comprado</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGiftFormOpen(false)}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] font-semibold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base"
                >
                  Guardar regalo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearChecked}
        title="¿Limpiar productos ya comprados?"
        description="Se quitarán de la lista los productos que ya están tachados."
        confirmLabel="Sí, limpiar"
        onCancel={() => setConfirmClearChecked(false)}
        onConfirm={async () => {
          await onClearCheckedShopping();
          setConfirmClearChecked(false);
        }}
      />

      <ConfirmDialog
        open={confirmDeleteGift !== null}
        title="¿Eliminar este regalo?"
        description={`Se quitará "${confirmDeleteGift?.title}" de la lista.`}
        onCancel={() => setConfirmDeleteGift(null)}
        onConfirm={async () => {
          if (confirmDeleteGift) {
            await onDeleteGiftItem(confirmDeleteGift.id);
            setConfirmDeleteGift(null);
          }
        }}
      />
    </div>
  );
}
