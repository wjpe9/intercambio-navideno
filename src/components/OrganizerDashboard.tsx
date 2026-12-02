import { useState } from 'react';
import { Check, Copy, KeyRound, Lock, RotateCcw, Share2, UserCheck } from 'lucide-react';
import {
  hasSavedOrganizerAccess,
  isDemoExchange,
  rememberOrganizerAccess,
  resetParticipantPinByOrganizer,
  updateExchangeSettings,
} from '../services/exchangeService';
import type { ExchangeDoc, ParticipantDoc, WishlistVisibility } from '../types/exchange';
import {
  buildGroupShareLink,
  buildWhatsAppInviteMessage,
  hashPin,
  validatePinFormat,
} from '../utils/exchangeLogic';

interface OrganizerDashboardProps {
  exchange: ExchangeDoc;
  participants: ParticipantDoc[];
  onSwitchToParticipantView: () => void;
}

export function OrganizerDashboard({
  exchange,
  participants,
  onSwitchToParticipantView,
}: OrganizerDashboardProps) {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() =>
    hasSavedOrganizerAccess(exchange.id),
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const [editingSettings, setEditingSettings] = useState(false);
  const [editTitle, setEditTitle] = useState(exchange.title);
  const [editBudget, setEditBudget] = useState(exchange.budget);
  const [editDate, setEditDate] = useState(exchange.eventDate);
  const [editLocation, setEditLocation] = useState(exchange.location);
  const [editVisibility, setEditVisibility] = useState<WishlistVisibility>(
    exchange.wishlistVisibility,
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? buildGroupShareLink(`${window.location.origin}${window.location.pathname}`, exchange.id)
      : `/?grupo=${exchange.id}`;

  const whatsappMessage = buildWhatsAppInviteMessage(
    exchange.title,
    shareUrl,
    exchange.eventDate,
    exchange.budget,
  );

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePinFormat(pinInput)) {
      setPinError('Ingresa tu PIN de organizador de 4 dígitos.');
      return;
    }
    const candidate = await hashPin(exchange.id, 'admin', pinInput);
    if (candidate !== exchange.adminPinHash) {
      setPinError('PIN de organizador incorrecto.');
      return;
    }
    rememberOrganizerAccess(exchange.id);
    setPinError(null);
    setIsUnlocked(true);
  };

  const handleCopy = async (text: string, type: 'link' | 'whatsapp') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2200);
      } else {
        setCopiedWhatsApp(true);
        setTimeout(() => setCopiedWhatsApp(false), 2200);
      }
    } catch {
      // Clipboard blocked in headless contexts; ignore silently
    }
  };

  const handleConfirmResetPin = async (participant: ParticipantDoc) => {
    setResettingId(participant.id);
    try {
      await resetParticipantPinByOrganizer(exchange.id, participant.id);
      setConfirmResetId(null);
      setResetNotice(
        `PIN de ${participant.name} restablecido. Ya puede entrar y crear uno nuevo sin cambiar su sorteo.`,
      );
    } finally {
      setResettingId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback(null);
    try {
      await updateExchangeSettings(exchange.id, {
        title: editTitle,
        budget: editBudget,
        eventDate: editDate,
        location: editLocation,
        wishlistVisibility: editVisibility,
      });
      setEditingSettings(false);
      setSettingsFeedback('Cambios guardados correctamente.');
    } catch (err) {
      setSettingsFeedback(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const completedCount = participants.filter((p) => p.hasSubmittedWishes).length;

  if (!isUnlocked) {
    return (
      <main className="relative z-10 max-w-md mx-auto px-4 pt-10 pb-16">
        <div className="bg-white border border-[#E6DDD0] rounded-2xl p-6 sm:p-8">
          <div className="w-11 h-11 rounded-xl bg-[#F3ECE1] text-[#163A2B] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#163A2B] mb-2">
            Panel de organizador
          </h1>
          <p className="text-sm text-[#5C635A] mb-5">
            Ingresa el PIN de 4 dígitos que elegiste al crear "{exchange.title}" para administrar los detalles o restablecer PINs olvidados.
          </p>
          {isDemoExchange(exchange.id) && (
            <p className="text-xs font-medium text-[#163A2B] bg-[#F3ECE1] rounded-xl px-3.5 py-2.5 mb-4">
              En este ejemplo de prueba el PIN de organizador es <strong className="tabular-nums">2026</strong>.
            </p>
          )}
          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label htmlFor="unlock-admin-pin" className="block text-xs font-semibold text-[#1E241E] mb-1.5">
                PIN de organizador
              </label>
              <input
                id="unlock-admin-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (pinError) setPinError(null);
                }}
                placeholder="••••"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-base tracking-[0.3em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>
            {pinError && (
              <p role="alert" className="text-xs font-medium text-[#A62626]">
                {pinError}
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#163A2B] hover:bg-[#0F291E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Desbloquear panel
            </button>
          </form>

          <button
            type="button"
            onClick={onSwitchToParticipantView}
            className="w-full min-h-[44px] mt-3 px-4 py-2 text-sm font-medium text-[#5C635A] hover:text-[#163A2B] transition-colors cursor-pointer"
          >
            Ir a la vista de participante
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#A62626] mb-1">
            Panel de organizador · Sin spoilers del sorteo
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163A2B] text-balance">
            {exchange.title}
          </h1>
          <p className="text-sm text-[#5C635A] mt-1">
            {exchange.eventDate || 'Fecha por confirmar'}
            <span aria-hidden="true"> · </span>
            {exchange.location || 'Lugar por confirmar'}
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{exchange.budget || 'Presupuesto libre'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSwitchToParticipantView}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#163A2B] hover:bg-[#0F291E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserCheck className="w-4 h-4" />
          <span>Entrar como participante</span>
        </button>
      </div>

      <section className="bg-[#163A2B] text-[#FAF6F0] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold">
            Comparte este enlace en tu grupo de WhatsApp
          </h2>
          <p className="text-xs sm:text-sm text-[#FAF6F0]/80 mt-1">
            Con este único enlace cada invitado elige su nombre, crea su propio PIN secreto de 4 dígitos y sube sus 3 deseos.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            readOnly
            aria-label="Enlace del grupo para compartir"
            value={shareUrl}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0F291E] border border-white/15 text-xs sm:text-sm text-[#FAF6F0] tabular-nums select-all"
          />
          <button
            type="button"
            onClick={() => handleCopy(shareUrl, 'link')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#163A2B] hover:bg-[#FAF6F0] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedLink ? 'Enlace copiado' : 'Copiar enlace'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C6922C] hover:bg-[#B38122] text-[#163A2B] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-4 h-4" />
            <span>Enviar por WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => handleCopy(whatsappMessage, 'whatsapp')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedWhatsApp ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedWhatsApp ? 'Mensaje copiado' : 'Copiar mensaje completo'}</span>
          </button>
        </div>
      </section>

      <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Progreso de participantes
            </h2>
            <p className="text-xs text-[#5C635A] mt-0.5 tabular-nums">
              {completedCount} de {participants.length} participantes ya registraron sus 3 deseos
            </p>
          </div>
          <span className="text-xs font-medium text-[#5C635A]">
            Privacidad: {exchange.wishlistVisibility === 'private' ? 'Solo quien te sacó' : 'Visible para todos'}
          </span>
        </div>

        {resetNotice && (
          <div
            role="status"
            className="p-3.5 rounded-xl border border-[#163A2B]/25 bg-[#F3ECE1] text-xs sm:text-sm font-medium text-[#163A2B]"
          >
            {resetNotice}
          </div>
        )}

        <ul className="divide-y divide-[#E6DDD0] border border-[#E6DDD0] rounded-xl overflow-hidden">
          {participants.map((p) => {
            const hasPin = p.pinHash.length > 0;
            const isConfirming = confirmResetId === p.id;
            return (
              <li
                key={p.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
              >
                <div className="min-w-0">
                  <p className="text-base font-semibold text-[#1E241E] truncate">{p.name}</p>
                  <p className="text-xs text-[#5C635A] mt-0.5">
                    {hasPin ? 'PIN personal creado' : 'Sin PIN todavía'}
                    <span aria-hidden="true"> · </span>
                    {p.hasSubmittedWishes ? '3 deseos listos' : 'Faltan sus 3 deseos'}
                  </p>
                </div>

                {hasPin && !isConfirming && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmResetId(p.id);
                      setResetNotice(null);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] hover:border-[#A62626]/40 text-xs font-semibold text-[#5C635A] hover:text-[#A62626] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restablecer PIN</span>
                  </button>
                )}

                {hasPin && isConfirming && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#A62626]">¿Olvidó su PIN?</span>
                    <button
                      type="button"
                      disabled={resettingId === p.id}
                      onClick={() => handleConfirmResetPin(p)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {resettingId === p.id ? 'Borrando...' : 'Sí, borrar PIN'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetId(null)}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F3ECE1] text-[#1E241E] text-xs font-medium transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}

                {!hasPin && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#5C635A]">
                    <KeyRound className="w-3.5 h-3.5" />
                    Esperando su primer ingreso
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Ajustes del evento y privacidad
            </h2>
            <p className="text-xs text-[#5C635A] mt-0.5">
              Actualiza presupuesto, fecha, lugar o si los deseos son privados o visibles para todo el grupo.
            </p>
          </div>
          {!editingSettings && (
            <button
              type="button"
              onClick={() => {
                setEditTitle(exchange.title);
                setEditBudget(exchange.budget);
                setEditDate(exchange.eventDate);
                setEditLocation(exchange.location);
                setEditVisibility(exchange.wishlistVisibility);
                setEditingSettings(true);
                setSettingsFeedback(null);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DDD0] hover:bg-[#F3ECE1] text-xs font-semibold text-[#163A2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Editar detalles
            </button>
          )}
        </div>

        {settingsFeedback && (
          <p className="mt-3 text-xs font-medium text-[#163A2B] bg-[#F3ECE1] rounded-xl px-3.5 py-2.5">
            {settingsFeedback}
          </p>
        )}

        {editingSettings && (
          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4 pt-4 border-t border-[#E6DDD0]">
            <div>
              <label htmlFor="edit-title" className="block text-xs font-semibold text-[#1E241E] mb-1">
                Nombre del intercambio
              </label>
              <input
                id="edit-title"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                maxLength={80}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="edit-budget" className="block text-xs font-semibold text-[#1E241E] mb-1">
                  Presupuesto
                </label>
                <input
                  id="edit-budget"
                  type="text"
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                  maxLength={60}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm"
                />
              </div>
              <div>
                <label htmlFor="edit-date" className="block text-xs font-semibold text-[#1E241E] mb-1">
                  Fecha
                </label>
                <input
                  id="edit-date"
                  type="text"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  maxLength={60}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm"
                />
              </div>
              <div>
                <label htmlFor="edit-location" className="block text-xs font-semibold text-[#1E241E] mb-1">
                  Lugar
                </label>
                <input
                  id="edit-location"
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  maxLength={100}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#1E241E] mb-2">Visibilidad de los deseos</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditVisibility('private')}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    editVisibility === 'private'
                      ? 'bg-[#163A2B] text-white border-[#163A2B]'
                      : 'bg-white text-[#1E241E] border-[#E6DDD0]'
                  }`}
                >
                  Privado (solo quien te sacó)
                </button>
                <button
                  type="button"
                  onClick={() => setEditVisibility('public')}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    editVisibility === 'public'
                      ? 'bg-[#163A2B] text-white border-[#163A2B]'
                      : 'bg-white text-[#1E241E] border-[#E6DDD0]'
                  }`}
                >
                  Visible para todo el grupo
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {savingSettings ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                onClick={() => setEditingSettings(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3ECE1] text-[#1E241E] text-sm font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
