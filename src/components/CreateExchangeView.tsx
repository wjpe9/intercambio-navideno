import { useState } from 'react';
import { ArrowLeft, Plus, Trash2, Users } from 'lucide-react';
import { createExchange } from '../services/exchangeService';
import type { WishlistVisibility } from '../types/exchange';
import { parseParticipantNames, validateExchangeInput } from '../utils/exchangeLogic';

interface CreateExchangeViewProps {
  onBack: () => void;
  onCreated: (exchangeId: string) => void;
}

export function CreateExchangeView({ onBack, onCreated }: CreateExchangeViewProps) {
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [wishlistVisibility, setWishlistVisibility] = useState<WishlistVisibility>('private');
  const [singleName, setSingleName] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [adminPin, setAdminPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddSingle = () => {
    const parsed = parseParticipantNames(singleName);
    if (parsed.length === 0) return;

    const existingKeys = new Set(participants.map((n) => n.toLocaleLowerCase('es')));
    const additions = parsed.filter((n) => !existingKeys.has(n.toLocaleLowerCase('es')));
    if (additions.length === 0) {
      setErrorMsg('Ese nombre ya está en la lista.');
      return;
    }

    setParticipants((prev) => [...prev, ...additions].slice(0, 60));
    setSingleName('');
    setErrorMsg(null);
  };

  const handleApplyBulk = () => {
    const parsed = parseParticipantNames(bulkText);
    if (parsed.length === 0) {
      setErrorMsg('Escribe al menos un nombre por línea o separado por comas.');
      return;
    }

    const existingKeys = new Set(participants.map((n) => n.toLocaleLowerCase('es')));
    const additions = parsed.filter((n) => !existingKeys.has(n.toLocaleLowerCase('es')));
    setParticipants((prev) => [...prev, ...additions].slice(0, 60));
    setBulkText('');
    setBulkMode(false);
    setErrorMsg(null);
  };

  const handleRemoveParticipant = (nameToRemove: string) => {
    setParticipants((prev) => prev.filter((name) => name !== nameToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateExchangeInput({
      title,
      budget,
      eventDate,
      location,
      participantNames: participants,
      adminPin,
    });

    if (!check.valid) {
      setErrorMsg(check.errors[0]);
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const exchangeId = await createExchange({
        title,
        budget,
        eventDate,
        location,
        wishlistVisibility,
        participantNames: participants,
        adminPin,
      });
      onCreated(exchangeId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No pudimos crear el intercambio. Intenta de nuevo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-16 sm:pt-10">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#5C635A] hover:text-[#163A2B] transition-colors mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Volver al inicio</span>
      </button>

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B] text-balance">
          Crear nuevo intercambio
        </h1>
        <p className="text-sm sm:text-base text-[#5C635A] mt-2">
          Configura los detalles del evento y la lista de personas. Cada participante elegirá su propio PIN secreto al entrar.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#163A2B]">
            01. Detalles del evento
          </h2>

          <div>
            <label htmlFor="exchange-title" className="block text-sm font-semibold text-[#1E241E] mb-1.5">
              Nombre del intercambio
            </label>
            <input
              id="exchange-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="Ej. Posada Familia Pérez 2026"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="exchange-budget" className="block text-sm font-semibold text-[#1E241E] mb-1.5">
                Presupuesto sugerido
              </label>
              <input
                id="exchange-budget"
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                maxLength={60}
                placeholder="Ej. $400 - $500 MXN"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>

            <div>
              <label htmlFor="exchange-date" className="block text-sm font-semibold text-[#1E241E] mb-1.5">
                Fecha del intercambio
              </label>
              <input
                id="exchange-date"
                type="text"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                maxLength={60}
                placeholder="Ej. 24 de diciembre · 8:00 PM"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="exchange-location" className="block text-sm font-semibold text-[#1E241E] mb-1.5">
              Lugar
            </label>
            <input
              id="exchange-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={100}
              placeholder="Ej. Casa de los Abuelos / Oficina Central"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
            />
          </div>
        </section>

        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#163A2B]">
            02. Privacidad de las listas de deseos
          </h2>
          <p className="text-sm text-[#5C635A]">
            Puedes cambiar esta opción después desde el panel de organizador.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Privacidad de deseos">
            <button
              type="button"
              onClick={() => setWishlistVisibility('private')}
              aria-pressed={wishlistVisibility === 'private'}
              className={`min-h-[56px] p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                wishlistVisibility === 'private'
                  ? 'border-[#163A2B] bg-[#163A2B] text-white'
                  : 'border-[#E6DDD0] bg-[#FAF6F0]/40 text-[#1E241E] hover:border-[#163A2B]/40'
              }`}
            >
              <span className="block text-sm font-semibold">Privado (Recomendado)</span>
              <span
                className={`block text-xs mt-1 ${
                  wishlistVisibility === 'private' ? 'text-white/80' : 'text-[#5C635A]'
                }`}
              >
                Solo la persona a la que le tocaste puede ver tus 3 deseos.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWishlistVisibility('public')}
              aria-pressed={wishlistVisibility === 'public'}
              className={`min-h-[56px] p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                wishlistVisibility === 'public'
                  ? 'border-[#163A2B] bg-[#163A2B] text-white'
                  : 'border-[#E6DDD0] bg-[#FAF6F0]/40 text-[#1E241E] hover:border-[#163A2B]/40'
              }`}
            >
              <span className="block text-sm font-semibold">Visible para todo el grupo</span>
              <span
                className={`block text-xs mt-1 ${
                  wishlistVisibility === 'public' ? 'text-white/80' : 'text-[#5C635A]'
                }`}
              >
                Todos pueden consultar el mural con las 3 opciones de cada quien.
              </span>
            </button>
          </div>
        </section>

        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                03. Participantes
              </h2>
              <p className="text-xs text-[#5C635A] mt-0.5 tabular-nums">
                {participants.length} {participants.length === 1 ? 'persona agregada' : 'personas agregadas'} · Mínimo 3
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBulkMode((prev) => !prev)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] hover:bg-[#F3ECE1] text-xs font-semibold text-[#163A2B] transition-colors cursor-pointer"
            >
              {bulkMode ? 'Agregar uno por uno' : 'Pegar lista completa'}
            </button>
          </div>

          {!bulkMode ? (
            <div className="flex gap-2.5">
              <div className="flex-1">
                <label htmlFor="single-participant-input" className="sr-only">
                  Nombre del participante
                </label>
                <input
                  id="single-participant-input"
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSingle();
                    }
                  }}
                  maxLength={50}
                  placeholder="Nombre (ej. Sofía)"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSingle}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#163A2B] hover:bg-[#0F291E] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label htmlFor="bulk-participants" className="block text-xs font-medium text-[#5C635A]">
                Escribe o pega los nombres (uno por línea o separados por comas)
              </label>
              <textarea
                id="bulk-participants"
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Ana\nLuis\nSofía\nMateo'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
              />
              <button
                type="button"
                onClick={handleApplyBulk}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#163A2B] hover:bg-[#0F291E] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Añadir nombres a la lista
              </button>
            </div>
          )}

          {participants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6DDD0] p-6 text-center text-sm text-[#5C635A]">
              <Users className="w-6 h-6 mx-auto mb-2 text-[#C6922C]" />
              Aún no agregas participantes. Empieza escribiendo al menos 3 nombres.
            </div>
          ) : (
            <ul className="divide-y divide-[#E6DDD0] border border-[#E6DDD0] rounded-xl overflow-hidden">
              {participants.map((name, index) => (
                <li
                  key={name}
                  className="px-4 py-2 flex items-center justify-between gap-3 bg-[#FAF6F0]/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-semibold text-[#5C635A] tabular-nums w-6">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-[#1E241E] truncate">{name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveParticipant(name)}
                    aria-label={`Quitar a ${name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#5C635A] hover:text-[#A62626] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#163A2B]">
            04. Tu PIN de organizador
          </h2>
          <p className="text-sm text-[#5C635A]">
            Te servirá para editar detalles del evento o restablecer el PIN de algún participante si lo olvida. Nunca verás los PINs de los demás ni a quién le tocó a nadie.
          </p>
          <div className="max-w-xs">
            <label htmlFor="admin-pin-input" className="block text-xs font-semibold text-[#1E241E] mb-1.5">
              PIN de 4 dígitos
            </label>
            <input
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={adminPin}
              onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Ej. 2026"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/50 text-base tracking-[0.3em] tabular-nums text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
            />
          </div>
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-[#A62626]/30 bg-[#A62626]/8 text-sm font-medium text-[#A62626]"
          >
            {errorMsg}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[50px] px-6 py-3.5 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] disabled:opacity-60 text-white text-base font-semibold transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Sorteando y guardando en la nube...' : 'Realizar sorteo y crear enlace'}
          </button>
        </div>
      </form>
    </main>
  );
}
