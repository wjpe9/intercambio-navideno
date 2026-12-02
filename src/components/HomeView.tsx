import { useState } from 'react';
import { ArrowRight, Gift } from 'lucide-react';
import heroGiftImg from '../assets/images/hero_holiday_stationery_1796228339630.jpg';
import type { RecentExchangeRef } from '../types/exchange';
import { HollyCornerMark, PineSprigDivider, WinterStarIcon } from './HolidayOrnaments';

interface HomeViewProps {
  recentExchanges: RecentExchangeRef[];
  onCreateExchange: () => void;
  onOpenExchange: (exchangeId: string, asOrganizer?: boolean) => void;
  onOpenDemo: () => void;
  joinSectionRef: React.RefObject<HTMLDivElement | null>;
}

export function HomeView({
  recentExchanges,
  onCreateExchange,
  onOpenExchange,
  onOpenDemo,
  joinSectionRef,
}: HomeViewProps) {
  const [groupCodeInput, setGroupCodeInput] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = groupCodeInput.trim();
    if (!raw) {
      setJoinError('Pega el enlace o escribe el código del grupo.');
      return;
    }

    let extracted = raw;
    try {
      if (raw.includes('http://') || raw.includes('https://') || raw.includes('grupo=')) {
        const url = new URL(raw.startsWith('http') ? raw : `https://example.com/${raw.replace(/^\?*/, '?')}`);
        const param = url.searchParams.get('grupo');
        if (param) {
          extracted = param.trim();
        }
      }
    } catch {
      // Fallback to raw value
    }

    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(extracted)) {
      setJoinError('El código no es válido. Verifica el enlace que te enviaron.');
      return;
    }

    setJoinError(null);
    onOpenExchange(extracted, false);
  };

  return (
    <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-16 sm:pt-12 sm:pb-20">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A62626] mb-3">
            <WinterStarIcon className="w-3.5 h-3.5 text-[#C6922C]" />
            <span>Edición Navideña · Celular y Web</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#163A2B] leading-[1.12] tracking-tight text-balance mb-4">
            Tu intercambio navideño, fácil y sin enredos
          </h1>
          <p className="text-base text-[#5C635A] leading-relaxed mb-6">
            Arma la lista, comparte un enlace por WhatsApp y deja que cada persona elija su PIN y sus 3 deseos antes de ver a quién le tocó.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mb-7">
            <button
              type="button"
              onClick={onCreateExchange}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Crear intercambio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenDemo}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-white border border-[#C6922C]/45 hover:border-[#163A2B]/50 text-[#163A2B] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Ver ejemplo</span>
            </button>
          </div>

          <div
            ref={joinSectionRef}
            className="relative bg-white border border-[#E6DDD0] ring-1 ring-inset ring-[#C6922C]/20 rounded-2xl p-4 sm:p-5"
          >
            <HollyCornerMark className="w-7 h-7 absolute top-2.5 right-2.5 pointer-events-none" />
            <form onSubmit={handleJoinSubmit} className="space-y-2">
              <label
                htmlFor="join-group-input"
                className="block text-xs font-semibold text-[#163A2B] pr-8"
              >
                ¿Te invitaron? Entra con el código o enlace
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="join-group-input"
                  type="text"
                  value={groupCodeInput}
                  onChange={(e) => {
                    setGroupCodeInput(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  placeholder="Ej. nav-8f3k2m9p o pega el enlace"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-sm text-[#1E241E] placeholder:text-[#5C635A]/60 focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#163A2B] hover:bg-[#0F291E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Entrar
                </button>
              </div>
              {joinError && (
                <p role="alert" className="text-xs font-medium text-[#A62626]">
                  {joinError}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 flex">
          <div className="w-full rounded-2xl p-2 bg-white border border-[#E6DDD0] ring-1 ring-inset ring-[#C6922C]/30 flex flex-col">
            <div className="w-full h-full rounded-xl overflow-hidden bg-[#F3ECE1]">
              {!heroImgFailed ? (
                <img
                  src={heroGiftImg}
                  alt="Caja de regalo verde pino con listón rojo y sello dorado sobre papel navideño"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-60 sm:h-72 lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-60 sm:h-72 lg:h-full flex flex-col items-center justify-center p-8 text-center bg-[#163A2B] text-[#FAF6F0]">
                  <Gift className="w-10 h-10 text-[#C6922C] mb-3" />
                  <p className="font-display text-lg font-semibold">Intercambio Navideño</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-10 mb-6">
        <PineSprigDivider />
      </div>

      <section>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <li>
            <p className="font-display text-base font-semibold text-[#163A2B] mb-1">
              <span className="text-[#C6922C] tabular-nums mr-1.5">01.</span>
              Crea y comparte
            </p>
            <p className="text-[#5C635A] leading-relaxed">
              Pon fecha, presupuesto, lugar y nombres; envía el enlace único por WhatsApp.
            </p>
          </li>
          <li>
            <p className="font-display text-base font-semibold text-[#163A2B] mb-1">
              <span className="text-[#C6922C] tabular-nums mr-1.5">02.</span>
              PIN secreto propio
            </p>
            <p className="text-[#5C635A] leading-relaxed">
              Cada persona crea su PIN de 4 dígitos al entrar; nadie más puede verlo.
            </p>
          </li>
          <li>
            <p className="font-display text-base font-semibold text-[#163A2B] mb-1">
              <span className="text-[#C6922C] tabular-nums mr-1.5">03.</span>
              3 deseos y listo
            </p>
            <p className="text-[#5C635A] leading-relaxed">
              Anota 3 ideas de regalo para destapar tu resultado y ver los deseos de quien te tocó.
            </p>
          </li>
        </ol>
      </section>

      {recentExchanges.length > 0 && (
        <section className="mt-10 pt-8 border-t border-[#E6DDD0]">
          <h2 className="font-display text-lg font-semibold text-[#163A2B] mb-3">
            Tus intercambios recientes
          </h2>
          <div className="divide-y divide-[#E6DDD0] bg-white border border-[#E6DDD0] rounded-2xl overflow-hidden">
            {recentExchanges.map((item) => (
              <div
                key={`${item.id}-${item.role}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1E241E] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#5C635A] mt-0.5">
                    {item.role === 'organizer'
                      ? 'Organizador'
                      : `Participante${item.participantName ? ` · ${item.participantName}` : ''}`}
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{item.id}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenExchange(item.id, item.role === 'organizer')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3ECE1] hover:bg-[#E6DDD0] text-[#163A2B] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Abrir
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
