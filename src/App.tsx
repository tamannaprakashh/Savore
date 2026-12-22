import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChefProfile,
  DiningViewName,
  Dish,
  MenuCategory,
  PageRoute,
  Reservation,
  SeatingPreference,
} from './types';
import { loadReservations } from './utils/storage';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DishModal } from './components/DishModal';
import { ChefModal } from './components/ChefModal';
import { ConciergeWidget } from './components/ConciergeWidget';
import {
  IntroSplash,
  hasSeenIntroThisSession,
  resetIntroSeen,
} from './components/IntroSplash';
import { AmbientAudioProvider, AmbientMuteButton } from './components/AmbientAudio';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { MenuPage } from './pages/MenuPage';
import { TastingMenuPage } from './pages/TastingMenuPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { GalleryPage } from './pages/GalleryPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPortal } from './pages/AdminPortal';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'about',
  'menu',
  'tasting-menu',
  'reserve',
  'gallery',
  'contact',
  'admin',
];

function parseHashRoute(): PageRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as PageRoute;
  if (VALID_ROUTES.includes(cleaned)) return cleaned;
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => parseHashRoute());
  const routeHistoryRef = useRef<PageRoute[]>([]);
  const [inspectedDish, setInspectedDish] = useState<Dish | null>(null);
  const [inspectedChef, setInspectedChef] = useState<ChefProfile | null>(null);
  const [preferredSeating, setPreferredSeating] =
    useState<SeatingPreference>('The Main Open Hearth');
  const [seatingNonce, setSeatingNonce] = useState(0);
  const [menuPreset, setMenuPreset] = useState<{
    category: MenuCategory;
    dietary: 'All' | 'Signature';
    nonce: number;
  }>({ category: 'All', dietary: 'All', nonce: 0 });
  const [reservations, setReservations] = useState<Reservation[]>(() => loadReservations());
  const [isConciergeOpen, setIsConciergeOpen] = useState(false);
  const [introState, setIntroState] = useState<'playing' | 'exiting' | 'done'>(() => {
    if (parseHashRoute() === 'admin' || hasSeenIntroThisSession()) {
      return 'done';
    }
    return 'playing';
  });
  const [introKey, setIntroKey] = useState(0);

  const navigate = useCallback(
    (next: PageRoute) => {
      if (route !== next) {
        routeHistoryRef.current = [...routeHistoryRef.current.slice(-12), route];
      }
      setRoute(next);
      window.location.hash = next === 'home' ? '/home' : `/${next}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route]
  );

  const handleBack = useCallback(() => {
    const history = routeHistoryRef.current;
    const target: PageRoute = history.length > 0 ? history[history.length - 1] : 'home';
    routeHistoryRef.current = history.length > 0 ? history.slice(0, -1) : [];
    setRoute(target);
    window.location.hash = target === 'home' ? '/home' : `/${target}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReplayIntro = useCallback(() => {
    resetIntroSeen();
    routeHistoryRef.current = [];
    setRoute('home');
    window.location.hash = '/home';
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroKey((k) => k + 1);
    setIntroState('playing');
  }, []);

  const handleIntroExitStart = useCallback(() => {
    setIntroState('exiting');
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroState('done');
  }, []);

  const reserveWithView = useCallback(
    (viewName: DiningViewName) => {
      setPreferredSeating(viewName);
      setSeatingNonce((n) => n + 1);
      navigate('reserve');
    },
    [navigate]
  );

  const jumpToMenu = useCallback(
    (options: { category?: MenuCategory; dietary?: 'All' | 'Signature' }) => {
      setMenuPreset((prev) => ({
        category: options.category ?? 'All',
        dietary: options.dietary ?? 'All',
        nonce: prev.nonce + 1,
      }));
      navigate('menu');
    },
    [navigate]
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Full-screen executive portal hides public header/footer while keeping global ambient audio mounted
  const showFloatingMute = route === 'menu' || route === 'reserve' || route === 'contact';

  return (
    <AmbientAudioProvider>
      {route === 'admin' ? (
        <AdminPortal
          reservations={reservations}
          onExit={() => navigate('home')}
        />
      ) : (
        <div className="relative min-h-screen flex flex-col bg-[#0B0908] text-[#F7F2E8]">
          <div className="maison-ambient-glow" aria-hidden="true" />
          <div className="maison-film-grain" aria-hidden="true" />

      <div
        className={`relative z-10 flex flex-col min-h-screen transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          introState === 'playing' ? 'opacity-90' : 'opacity-100'
        }`}
      >
        <Navbar currentRoute={route} onNavigate={navigate} onBack={handleBack} />

        <main className="flex-1">
          {route === 'home' && (
            <HomePage
              onNavigate={navigate}
              onInspectDish={setInspectedDish}
              onInspectChef={setInspectedChef}
              onJumpToMenu={jumpToMenu}
              isConciergeOpen={isConciergeOpen}
              introComplete={introState === 'done'}
            />
          )}
          {route === 'about' && (
            <AboutPage
              onNavigate={navigate}
              onInspectChef={setInspectedChef}
              isModalOpen={inspectedChef !== null || isConciergeOpen}
            />
          )}
          {route === 'menu' && (
            <MenuPage
              key={menuPreset.nonce}
              onInspectDish={setInspectedDish}
              initialCategory={menuPreset.category}
              initialDietary={menuPreset.dietary}
            />
          )}
          {route === 'tasting-menu' && (
            <TastingMenuPage
              onReserveChefsTable={() => reserveWithView('The Main Open Hearth')}
              isModalOpen={inspectedDish !== null || inspectedChef !== null || isConciergeOpen}
            />
          )}
          {route === 'reserve' && (
            <ReservationsPage
              key={seatingNonce}
              initialSeating={preferredSeating}
              onBookingCreated={(updated) => setReservations(updated)}
            />
          )}
          {route === 'gallery' && (
            <GalleryPage onReserveView={reserveWithView} />
          )}
          {route === 'contact' && <ContactPage />}
        </main>

        <Footer onNavigate={navigate} onReplayIntro={handleReplayIntro} />

        {/* Subtle bottom-corner scrim strictly behind AUTO-SCROLL pill and CONCIERGE button */}
        <div
          aria-hidden="true"
          className="fixed bottom-0 left-0 right-0 h-[116px] z-20 pointer-events-none scrim-bottom-controls"
        />
      </div>

      <DishModal
        dish={inspectedDish}
        onClose={() => setInspectedDish(null)}
        onReserveClick={() => navigate('reserve')}
      />

      <ChefModal
        chef={inspectedChef}
        onClose={() => setInspectedChef(null)}
        onReserveClick={() => navigate('reserve')}
      />

      <ConciergeWidget
        onNavigate={navigate}
        onOpenChange={setIsConciergeOpen}
      />

          {showFloatingMute && <AmbientMuteButton variant="floating" />}

          {introState !== 'done' && (
            <IntroSplash
              key={introKey}
              onExitStart={handleIntroExitStart}
              onComplete={handleIntroComplete}
            />
          )}
        </div>
      )}
    </AmbientAudioProvider>
  );
}
