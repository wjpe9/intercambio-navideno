import { WinterStarIcon } from './HolidayOrnaments';

interface TopBarProps {
  currentView: 'home' | 'create' | 'organizer' | 'participant';
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onOpenDemo: () => void;
  onScrollToJoin: () => void;
}

export function TopBar({
  currentView,
  onNavigateHome,
  onNavigateCreate,
  onOpenDemo,
  onScrollToJoin,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#163A2B] text-[#FAF6F0] border-b border-[#C6922C]/45">
      <div className="holiday-ribbon h-1 w-full" aria-hidden="true" />
      <div className="max-w-4xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="font-display text-[15px] sm:text-lg font-semibold tracking-tight text-[#FAF6F0] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
        >
          <WinterStarIcon className="w-4 h-4 text-[#C6922C] shrink-0" />
          <span>
            Intercambio Navideño{' '}
            <span className="text-[11px] sm:text-xs font-medium text-[#C6922C]">· wjpe</span>
          </span>
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#FAF6F0]/80"
        >
          <button
            type="button"
            onClick={onNavigateHome}
            className={`min-h-[44px] px-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'home' ? 'text-white underline decoration-[#C6922C] underline-offset-4' : ''
            }`}
          >
            Inicio
          </button>
          <button
            type="button"
            onClick={onScrollToJoin}
            className="min-h-[44px] px-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={onOpenDemo}
            className="min-h-[44px] px-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ejemplo
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNavigateCreate}
            className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] border border-[#C6922C]/35 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Crear sorteo
          </button>
        </div>
      </div>
    </header>
  );
}
