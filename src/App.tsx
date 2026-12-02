/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CreateExchangeView } from './components/CreateExchangeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { OrganizerDashboard } from './components/OrganizerDashboard';
import { ParticipantPortal } from './components/ParticipantPortal';
import { SnowAccent } from './components/SnowAccent';
import { TopBar } from './components/TopBar';
import { DEMO_EXCHANGE_ID } from './services/demoData';
import {
  getRecentExchanges,
  subscribeToExchange,
  subscribeToParticipants,
} from './services/exchangeService';
import type { ExchangeDoc, ParticipantDoc, RecentExchangeRef } from './types/exchange';
import { extractRouteFromSearch } from './utils/exchangeLogic';

type ActiveView = 'home' | 'create' | 'organizer' | 'participant';

export default function App() {
  const initialRoute = extractRouteFromSearch(
    typeof window !== 'undefined' ? window.location.search : '',
  );

  const [view, setView] = useState<ActiveView>(() => {
    if (initialRoute.exchangeId) {
      return initialRoute.adminMode ? 'organizer' : 'participant';
    }
    if (initialRoute.autostart) {
      return 'participant';
    }
    return 'home';
  });

  const [activeExchangeId, setActiveExchangeId] = useState<string | null>(() => {
    if (initialRoute.exchangeId) return initialRoute.exchangeId;
    if (initialRoute.autostart) return DEMO_EXCHANGE_ID;
    return null;
  });

  const [exchange, setExchange] = useState<ExchangeDoc | null>(null);
  const [participants, setParticipants] = useState<ParticipantDoc[]>([]);
  const [loadingExchange, setLoadingExchange] = useState<boolean>(
    Boolean(initialRoute.exchangeId || initialRoute.autostart),
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recentExchanges, setRecentExchanges] = useState<RecentExchangeRef[]>(() =>
    getRecentExchanges(),
  );

  const joinSectionRef = useRef<HTMLDivElement | null>(null);

  const refreshRecent = useCallback(() => {
    setRecentExchanges(getRecentExchanges());
  }, []);

  const syncUrl = useCallback((exchangeId: string | null, asOrganizer = false) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('autostart');
    if (exchangeId) {
      url.searchParams.set('grupo', exchangeId);
      if (asOrganizer) {
        url.searchParams.set('admin', '1');
      } else {
        url.searchParams.delete('admin');
      }
    } else {
      url.searchParams.delete('grupo');
      url.searchParams.delete('admin');
    }
    window.history.pushState({}, '', url.toString());
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const route = extractRouteFromSearch(window.location.search);
      if (route.exchangeId) {
        setActiveExchangeId(route.exchangeId);
        setView(route.adminMode ? 'organizer' : 'participant');
      } else {
        setActiveExchangeId(null);
        setExchange(null);
        setParticipants([]);
        setView('home');
      }
      refreshRecent();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [refreshRecent]);

  useEffect(() => {
    if (!activeExchangeId) {
      setExchange(null);
      setParticipants([]);
      setLoadingExchange(false);
      setLoadError(null);
      return;
    }

    setLoadingExchange(true);
    setLoadError(null);

    const unsubExchange = subscribeToExchange(
      activeExchangeId,
      (docData) => {
        setExchange(docData);
        setLoadingExchange(false);
      },
      () => {
        setLoadError('No pudimos cargar este intercambio. Revisa tu conexión o el enlace.');
        setLoadingExchange(false);
      },
    );

    const unsubParticipants = subscribeToParticipants(
      activeExchangeId,
      (list) => {
        setParticipants(list);
      },
      () => {
        setLoadError('No pudimos cargar la lista de participantes.');
      },
    );

    return () => {
      unsubExchange();
      unsubParticipants();
    };
  }, [activeExchangeId]);

  const navigateHome = () => {
    setActiveExchangeId(null);
    setView('home');
    syncUrl(null);
    refreshRecent();
  };

  const navigateCreate = () => {
    setActiveExchangeId(null);
    setView('create');
    syncUrl(null);
  };

  const openExchange = (exchangeId: string, asOrganizer = false) => {
    setActiveExchangeId(exchangeId);
    setView(asOrganizer ? 'organizer' : 'participant');
    syncUrl(exchangeId, asOrganizer);
    refreshRecent();
  };

  const openDemo = () => {
    openExchange(DEMO_EXCHANGE_ID, false);
  };

  const scrollToJoin = () => {
    if (view !== 'home') {
      navigateHome();
      setTimeout(() => {
        joinSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    } else {
      joinSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <ErrorBoundary onReset={navigateHome}>
      <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#1E241E] relative">
        <SnowAccent />

        <TopBar
          currentView={view}
          onNavigateHome={navigateHome}
          onNavigateCreate={navigateCreate}
          onOpenDemo={openDemo}
          onScrollToJoin={scrollToJoin}
        />

        <div className="flex-1">
          {view === 'home' && (
            <HomeView
              recentExchanges={recentExchanges}
              onCreateExchange={navigateCreate}
              onOpenExchange={openExchange}
              onOpenDemo={openDemo}
              joinSectionRef={joinSectionRef}
            />
          )}

          {view === 'create' && (
            <CreateExchangeView
              onBack={navigateHome}
              onCreated={(newId) => openExchange(newId, true)}
            />
          )}

          {(view === 'organizer' || view === 'participant') && (
            <>
              {loadingExchange ? (
                <main className="relative z-10 max-w-xl mx-auto px-4 py-16 text-center">
                  <div className="bg-white border border-[#E6DDD0] rounded-2xl p-8">
                    <p className="font-display text-xl text-[#163A2B] font-semibold">
                      Abriendo intercambio...
                    </p>
                    <p className="text-sm text-[#5C635A] mt-2">
                      Cargando participantes y detalles del evento.
                    </p>
                  </div>
                </main>
              ) : loadError ? (
                <main className="relative z-10 max-w-xl mx-auto px-4 py-16 text-center">
                  <div className="bg-white border border-[#E6DDD0] rounded-2xl p-8 space-y-4">
                    <h1 className="font-display text-2xl font-semibold text-[#A62626]">
                      No pudimos abrir el grupo
                    </h1>
                    <p className="text-sm text-[#5C635A]">{loadError}</p>
                    <button
                      type="button"
                      onClick={navigateHome}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#163A2B] text-white text-sm font-semibold cursor-pointer"
                    >
                      Volver al inicio
                    </button>
                  </div>
                </main>
              ) : !exchange ? (
                <main className="relative z-10 max-w-xl mx-auto px-4 py-16 text-center">
                  <div className="bg-white border border-[#E6DDD0] rounded-2xl p-8 space-y-4">
                    <h1 className="font-display text-2xl font-semibold text-[#163A2B]">
                      Intercambio no encontrado
                    </h1>
                    <p className="text-sm text-[#5C635A]">
                      Revisa que el código o enlace del grupo esté completo.
                    </p>
                    <button
                      type="button"
                      onClick={navigateHome}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#A62626] text-white text-sm font-semibold cursor-pointer"
                    >
                      Ir al inicio
                    </button>
                  </div>
                </main>
              ) : view === 'organizer' ? (
                <OrganizerDashboard
                  exchange={exchange}
                  participants={participants}
                  onSwitchToParticipantView={() => openExchange(exchange.id, false)}
                />
              ) : (
                <ParticipantPortal
                  exchange={exchange}
                  participants={participants}
                  onOpenOrganizerPanel={() => openExchange(exchange.id, true)}
                />
              )}
            </>
          )}
        </div>

        <footer className="relative z-10 border-t border-[#E6DDD0] py-6 px-4 text-center text-xs text-[#5C635A]">
          <div className="max-w-4xl mx-auto">
            <span>© 2026 Intercambio Navideño · Creado por wjpe</span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
