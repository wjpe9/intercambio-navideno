import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Check, Edit3, Gift, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import pineEmblemImg from '../assets/images/festive_pine_emblem_1796228340654.jpg';
import { HollyCornerMark, PineSprigDivider, WinterStarIcon } from './HolidayOrnaments';
import { resetDemoStore } from '../services/demoData';
import {
  claimParticipantPin,
  getParticipantRememberedPin,
  isDemoExchange,
  saveParticipantWishes,
  saveRecentExchange,
  subscribeToWishlist,
  verifyAndLoadAssignment,
} from '../services/exchangeService';
import type {
  AssignmentDoc,
  ExchangeDoc,
  ParticipantDoc,
  WishlistDoc,
} from '../types/exchange';
import { validatePinFormat, validateThreeWishes } from '../utils/exchangeLogic';
import { WishlistBoard } from './WishlistBoard';

interface ParticipantPortalProps {
  exchange: ExchangeDoc;
  participants: ParticipantDoc[];
  onOpenOrganizerPanel: () => void;
}

export function ParticipantPortal({
  exchange,
  participants,
  onOpenOrganizerPanel,
}: ParticipantPortalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'mine' | 'board'>('mine');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [pinConfirmInput, setPinConfirmInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [unlockedAssignment, setUnlockedAssignment] = useState<AssignmentDoc | null>(null);
  const [myWishlist, setMyWishlist] = useState<WishlistDoc | null>(null);
  const [receiverWishlist, setReceiverWishlist] = useState<WishlistDoc | null>(null);

  const [wish1, setWish1] = useState('');
  const [wish2, setWish2] = useState('');
  const [wish3, setWish3] = useState('');
  const [wishError, setWishError] = useState<string | null>(null);
  const [savingWishes, setSavingWishes] = useState(false);
  const [isEditingOwnWishes, setIsEditingOwnWishes] = useState(false);
  const [wishesSavedNotice, setWishesSavedNotice] = useState(false);
  const [emblemFailed, setEmblemFailed] = useState(false);

  const selectedParticipant =
    participants.find((p) => p.id === selectedParticipantId) || null;

  useEffect(() => {
    if (!unlockedAssignment) {
      setMyWishlist(null);
      setReceiverWishlist(null);
      return;
    }

    const unsubMine = subscribeToWishlist(
      exchange.id,
      unlockedAssignment.myWishlistKey,
      (docData) => {
        setMyWishlist(docData);
        if (docData?.wishes) {
          setWish1(docData.wishes[0]);
          setWish2(docData.wishes[1]);
          setWish3(docData.wishes[2]);
        }
      },
      () => {
        // Ignore non-fatal subscription error until user saves
      },
    );

    const unsubReceiver = subscribeToWishlist(
      exchange.id,
      unlockedAssignment.receiverWishlistKey,
      (docData) => {
        setReceiverWishlist(docData);
      },
      () => {
        // Ignore if recipient has not created wishlist yet
      },
    );

    return () => {
      unsubMine();
      unsubReceiver();
    };
  }, [exchange.id, unlockedAssignment]);

  // If exchange was switched to public and participant already submitted wishes, sync publicWishes
  useEffect(() => {
    if (
      exchange.wishlistVisibility === 'public' &&
      selectedParticipant &&
      selectedParticipant.hasSubmittedWishes &&
      selectedParticipant.publicWishes.length === 0 &&
      unlockedAssignment &&
      myWishlist?.wishes
    ) {
      void saveParticipantWishes(
        exchange.id,
        selectedParticipant,
        unlockedAssignment.myWishlistKey,
        myWishlist.wishes,
        true,
      );
    }
  }, [
    exchange.id,
    exchange.wishlistVisibility,
    selectedParticipant,
    unlockedAssignment,
    myWishlist,
  ]);

  const handleSelectParticipant = (participant: ParticipantDoc) => {
    setSelectedParticipantId(participant.id);
    const remembered = getParticipantRememberedPin(exchange.id, participant.id);
    setPinInput(remembered && participant.pinHash ? remembered : '');
    setPinConfirmInput('');
    setPinError(null);
    setUnlockedAssignment(null);
    setIsEditingOwnWishes(false);
    setWish1('');
    setWish2('');
    setWish3('');
    setWishError(null);
  };

  const handleResetSelection = () => {
    setSelectedParticipantId(null);
    setUnlockedAssignment(null);
    setPinInput('');
    setPinConfirmInput('');
    setPinError(null);
    setIsEditingOwnWishes(false);
  };

  const handleCreateOrVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParticipant) return;

    if (!validatePinFormat(pinInput)) {
      setPinError('Tu PIN debe tener exactamente 4 dígitos numéricos.');
      return;
    }

    setPinError(null);
    setIsVerifying(true);
    try {
      const isFirstTime = selectedParticipant.pinHash === '';
      let updatedParticipant = selectedParticipant;

      if (isFirstTime) {
        if (pinInput !== pinConfirmInput) {
          setPinError('Los dos PINs no coinciden. Escríbelos igual.');
          setIsVerifying(false);
          return;
        }
        const pinHash = await claimParticipantPin(
          exchange.id,
          selectedParticipant.id,
          pinInput,
        );
        updatedParticipant = { ...selectedParticipant, pinHash };
      }

      const assignment = await verifyAndLoadAssignment(
        exchange.id,
        updatedParticipant,
        pinInput,
      );

      saveRecentExchange({
        id: exchange.id,
        title: exchange.title,
        role: 'participant',
        participantName: selectedParticipant.name,
        savedAt: Date.now(),
      });

      setUnlockedAssignment(assignment);
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : 'No se pudo verificar tu PIN.',
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSaveWishes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParticipant || !unlockedAssignment) return;

    const check = validateThreeWishes([wish1, wish2, wish3]);
    if (!check.valid) {
      setWishError(check.error || 'Escribe las 3 opciones de regalo.');
      return;
    }

    setWishError(null);
    setSavingWishes(true);
    try {
      await saveParticipantWishes(
        exchange.id,
        selectedParticipant,
        unlockedAssignment.myWishlistKey,
        check.sanitized,
        exchange.wishlistVisibility === 'public',
      );
      setIsEditingOwnWishes(false);
      setWishesSavedNotice(true);
      setTimeout(() => setWishesSavedNotice(false), 2600);
    } catch (err) {
      setWishError(
        err instanceof Error ? err.message : 'No pudimos guardar tus 3 deseos.',
      );
    } finally {
      setSavingWishes(false);
    }
  };

  const allThreeFilled =
    wish1.trim().length > 0 && wish2.trim().length > 0 && wish3.trim().length > 0;

  return (
    <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-16 sm:pt-8 space-y-6">
      {isDemoExchange(exchange.id) && (
        <div className="bg-[#F3ECE1] border border-[#E6DDD0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#1E241E]">
            <strong className="font-semibold text-[#163A2B]">Modo ejemplo interactivo:</strong>{' '}
            Prueba con <strong>Sofía</strong> (crea tu propio PIN) o entra como <strong>Mateo</strong> con PIN <span className="font-semibold tabular-nums">1111</span>.
          </div>
          <button
            type="button"
            onClick={() => {
              void resetDemoStore().then(() => handleResetSelection());
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E6DDD0] text-xs font-semibold text-[#163A2B] hover:bg-[#FAF6F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reiniciar ejemplo
          </button>
        </div>
      )}

      <section className="relative bg-white border border-[#E6DDD0] ring-1 ring-inset ring-[#C6922C]/25 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {!emblemFailed ? (
            <img
              src={pineEmblemImg}
              alt="Ilustración navideña de ramas de pino y listón dorado"
              referrerPolicy="no-referrer"
              onError={() => setEmblemFailed(true)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-[#C6922C]/35 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-[#163A2B] text-[#C6922C] flex items-center justify-center shrink-0">
              <Gift className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#163A2B] text-balance">
              {exchange.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C635A] mt-1">
              {exchange.eventDate || 'Fecha por confirmar'}
              <span aria-hidden="true"> · </span>
              {exchange.location || 'Lugar por confirmar'}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums font-medium text-[#1E241E]">
                {exchange.budget || 'Presupuesto libre'}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenOrganizerPanel}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DDD0] hover:bg-[#F3ECE1] text-xs font-semibold text-[#163A2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Soy el organizador
        </button>
      </section>

      {exchange.wishlistVisibility === 'public' && (
        <div
          role="tablist"
          aria-label="Secciones del intercambio"
          className="inline-flex p-1 rounded-xl bg-[#F3ECE1] border border-[#E6DDD0]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mine'}
            onClick={() => setActiveTab('mine')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'mine'
                ? 'bg-white text-[#163A2B] shadow-xs'
                : 'text-[#5C635A] hover:text-[#163A2B]'
            }`}
          >
            Mi sorteo y deseos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'board'}
            onClick={() => setActiveTab('board')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'board'
                ? 'bg-white text-[#163A2B] shadow-xs'
                : 'text-[#5C635A] hover:text-[#163A2B]'
            }`}
          >
            Mural de deseos
          </button>
        </div>
      )}

      {activeTab === 'board' && exchange.wishlistVisibility === 'public' ? (
        <WishlistBoard participants={participants} />
      ) : !selectedParticipant ? (
        <section className="relative bg-white border border-[#E6DDD0] ring-1 ring-inset ring-[#C6922C]/20 rounded-2xl p-5 sm:p-6 space-y-4">
          <HollyCornerMark className="w-7 h-7 absolute top-3 right-3 pointer-events-none" />
          <div className="pr-8">
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              1. Elige tu nombre para entrar
            </h2>
            <p className="text-sm text-[#5C635A] mt-1">
              Toca tu nombre. Si es tu primera vez, crearás un PIN secreto de 4 dígitos que solo tú conocerás.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {participants.map((p) => {
              const hasPin = p.pinHash.length > 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectParticipant(p)}
                  className="min-h-[60px] p-4 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/40 hover:bg-[#F3ECE1] hover:border-[#163A2B]/40 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="block text-base font-semibold text-[#1E241E] truncate">
                      {p.name}
                    </span>
                    <span className="block text-xs text-[#5C635A] mt-0.5">
                      {hasPin ? 'Ya tiene PIN · Entrar' : 'Primera vez · Crear PIN'}
                    </span>
                  </div>
                  <KeyRound className="w-4 h-4 text-[#163A2B] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      ) : !unlockedAssignment ? (
        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-8 max-w-lg mx-auto space-y-5">
          <button
            type="button"
            onClick={handleResetSelection}
            className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-[#5C635A] hover:text-[#163A2B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Cambiar nombre</span>
          </button>

          <div>
            <p className="text-xs font-semibold text-[#A62626] mb-1">
              Hola, {selectedParticipant.name}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              {selectedParticipant.pinHash === ''
                ? 'Crea tu PIN secreto de 4 dígitos'
                : 'Ingresa tu PIN de 4 dígitos'}
            </h2>
            <p className="text-sm text-[#5C635A] mt-1.5 leading-relaxed">
              {selectedParticipant.pinHash === ''
                ? 'Solo tú sabrás este PIN (ni el organizador puede verlo). Úsalo cada vez que quieras volver a entrar.'
                : 'Escribe el PIN de 4 dígitos que creaste para ver tu sorteo y los deseos de quien te tocó.'}
            </p>
          </div>

          <form onSubmit={handleCreateOrVerifyPin} className="space-y-4">
            <div>
              <label htmlFor="participant-pin" className="block text-xs font-semibold text-[#1E241E] mb-1.5">
                {selectedParticipant.pinHash === '' ? 'Elige 4 números' : 'Tu PIN'}
              </label>
              <input
                id="participant-pin"
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (pinError) setPinError(null);
                }}
                placeholder="••••"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-lg tracking-[0.4em] text-center tabular-nums text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>

            {selectedParticipant.pinHash === '' && (
              <div>
                <label htmlFor="participant-pin-confirm" className="block text-xs font-semibold text-[#1E241E] mb-1.5">
                  Confirma tus 4 números
                </label>
                <input
                  id="participant-pin-confirm"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  value={pinConfirmInput}
                  onChange={(e) => {
                    setPinConfirmInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    if (pinError) setPinError(null);
                  }}
                  placeholder="••••"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-lg tracking-[0.4em] text-center tabular-nums text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
                />
              </div>
            )}

            {pinError && (
              <p role="alert" className="text-xs font-medium text-[#A62626]">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {isVerifying
                ? 'Verificando...'
                : selectedParticipant.pinHash === ''
                  ? 'Guardar PIN y continuar'
                  : 'Entrar a mi intercambio'}
            </button>
          </form>

          {selectedParticipant.pinHash !== '' && (
            <div className="pt-3 border-t border-[#E6DDD0] text-xs text-[#5C635A] leading-relaxed flex gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#163A2B] shrink-0 mt-0.5" />
              <span>
                <strong>¿Olvidaste tu PIN?</strong> Pídele al organizador que presione "Restablecer PIN" junto a tu nombre en su panel. Podrás elegir un PIN nuevo sin cambiar tu sorteo.
              </span>
            </div>
          )}
        </section>
      ) : !selectedParticipant.hasSubmittedWishes || isEditingOwnWishes ? (
        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-8 max-w-xl mx-auto space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#A62626]">
              {isEditingOwnWishes
                ? `Editando los deseos de ${selectedParticipant.name}`
                : `Paso obligatorio para ${selectedParticipant.name}`}
            </span>
            {!isEditingOwnWishes && (
              <span className="inline-flex items-center gap-1 text-xs text-[#5C635A]">
                <Lock className="w-3.5 h-3.5" />
                Resultado bloqueado
              </span>
            )}
          </div>

          <div>
            <h2 className="font-display text-2xl font-semibold text-[#163A2B] text-balance">
              {isEditingOwnWishes
                ? 'Actualiza tus 3 opciones de regalo'
                : 'Escribe 3 opciones de regalo antes de ver quien te tocó'}
            </h2>
            <p className="text-sm text-[#5C635A] mt-1.5 leading-relaxed">
              {exchange.wishlistVisibility === 'private'
                ? 'Solo la persona a la que le tocaste podrá ver estas 3 ideas.'
                : 'Estas 3 ideas ayudarán a quien te tocó y aparecerán en el mural del grupo.'}
            </p>
          </div>

          <form onSubmit={handleSaveWishes} className="space-y-4">
            <div>
              <label htmlFor="wish-1" className="block text-xs font-semibold text-[#1E241E] mb-1">
                Opción 1
              </label>
              <input
                id="wish-1"
                type="text"
                maxLength={160}
                value={wish1}
                onChange={(e) => setWish1(e.target.value)}
                placeholder="Ej. Termo térmico o taza bonita para café"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>

            <div>
              <label htmlFor="wish-2" className="block text-xs font-semibold text-[#1E241E] mb-1">
                Opción 2
              </label>
              <input
                id="wish-2"
                type="text"
                maxLength={160}
                value={wish2}
                onChange={(e) => setWish2(e.target.value)}
                placeholder="Ej. Libro de misterio o libreta pasta dura"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>

            <div>
              <label htmlFor="wish-3" className="block text-xs font-semibold text-[#1E241E] mb-1">
                Opción 3
              </label>
              <input
                id="wish-3"
                type="text"
                maxLength={160}
                value={wish3}
                onChange={(e) => setWish3(e.target.value)}
                placeholder="Ej. Pantuflas cálidas talla 26 o calcetines"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>

            {wishError && (
              <p role="alert" className="text-xs font-medium text-[#A62626]">
                {wishError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={!allThreeFilled || savingWishes}
                className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] disabled:opacity-45 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {savingWishes
                  ? 'Guardando...'
                  : isEditingOwnWishes
                    ? 'Guardar cambios'
                    : 'Guardar 3 deseos y revelar sorteo'}
              </button>
              {isEditingOwnWishes && (
                <button
                  type="button"
                  onClick={() => setIsEditingOwnWishes(false)}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#F3ECE1] text-[#1E241E] text-sm font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetSelection}
              className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-[#5C635A] hover:text-[#163A2B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Salir de {selectedParticipant.name}</span>
            </button>
            {wishesSavedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163A2B]">
                <Check className="w-4 h-4" />
                Tus 3 deseos quedaron guardados
              </span>
            )}
          </div>

          <motion.section
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.16 }}
            className="bg-[#163A2B] text-[#FAF6F0] rounded-2xl overflow-hidden border border-[#C6922C]/55 ring-1 ring-inset ring-[#C6922C]/30"
          >
            <div className="holiday-ribbon h-1.5 w-full" aria-hidden="true" />
            <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/15">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6922C] mb-1.5">
                  <WinterStarIcon className="w-3.5 h-3.5" />
                  <span>¡Feliz intercambio! · Resultado privado de {selectedParticipant.name}</span>
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  Te tocó regalar a: {unlockedAssignment.receiverName}
                </h2>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#0F291E] border border-[#C6922C]/50 flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6 text-[#C6922C]" />
              </div>
            </div>

            <div className="pt-6">
              <h3 className="text-sm font-semibold text-[#C6922C] mb-3">
                Sus 3 opciones de regalo
              </h3>

              {receiverWishlist && receiverWishlist.wishes.length === 3 ? (
                <ol className="space-y-3">
                  {receiverWishlist.wishes.map((wish, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0F291E] border border-white/10"
                    >
                      <span className="text-sm font-semibold text-[#C6922C] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span className="text-sm sm:text-base text-[#FAF6F0]">{wish}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="p-4 rounded-xl bg-[#0F291E] border border-white/10 text-sm text-[#FAF6F0]/85 leading-relaxed">
                  {unlockedAssignment.receiverName} aún no registra sus 3 opciones de regalo. Vuelve a entrar con tu mismo PIN más tarde y aparecerán aquí automáticamente.
                </div>
              )}
            </div>
            </div>
          </motion.section>

          <PineSprigDivider />

          <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#163A2B]">
                  Tus 3 deseos registrados
                </h3>
                <p className="text-xs text-[#5C635A] mt-0.5">
                  Si cambias de opinión, puedes editarlos en cualquier momento.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingOwnWishes(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DDD0] hover:bg-[#F3ECE1] text-xs font-semibold text-[#163A2B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar mis deseos</span>
              </button>
            </div>

            <ol className="space-y-2">
              {(myWishlist?.wishes || [wish1, wish2, wish3]).map((w, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-[#1E241E] py-1.5 border-b last:border-b-0 border-[#E6DDD0]"
                >
                  <span className="text-xs font-semibold text-[#A62626] tabular-nums pt-0.5">
                    0{idx + 1}
                  </span>
                  <span>{w}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </main>
  );
}
