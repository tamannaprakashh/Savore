import { useEffect, useState } from 'react';
import { ChevronLeft, Menu, X } from 'lucide-react';
import { PageRoute } from '../types';
import { SavoreLogo } from './MaisonMonogram';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onBack?: () => void;
}

const NAV_LINKS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'Story' },
  { id: 'menu', label: 'Menu' },
  { id: 'tasting-menu', label: 'Tasting' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({ currentRoute, onNavigate, onBack }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleLinkClick = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <>
      {/* Subtle 120px top-down scrim protecting fixed navigation links over bright photography */}
      <div
        aria-hidden="true"
        className={`fixed top-0 left-0 right-0 h-[120px] z-30 pointer-events-none scrim-top-nav transition-opacity duration-700 ${
          scrolled || currentRoute !== 'home' ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled || currentRoute !== 'home'
            ? 'bg-[#0B0908]/88 backdrop-blur-xl border-b border-[#D6B270]/22 shadow-[0_14px_38px_rgba(0,0,0,0.52)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-14 h-20 flex items-center justify-between gap-6">
          {/* Top-Left Back Option (on inner pages) + SAVORÉ Logo */}
          <div className="inline-flex items-center gap-3 sm:gap-5 shrink-0">
            {currentRoute !== 'home' && (
              <button
                type="button"
                onClick={() => (onBack ? onBack() : handleLinkClick('home'))}
                aria-label="Go back to previous page"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 border border-[#D6B270]/35 bg-[#0B0908]/60 text-[#F3E2BE] hover:border-[#F3E2BE] hover:bg-[#16120F]/90 transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[1.5]" />
                <span className="hidden sm:inline font-label text-[9px] tracking-[0.2em]">Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="group inline-flex items-center gap-3.5 whitespace-nowrap shrink-0 cursor-pointer foil-over-photo focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
            >
              <SavoreLogo variant="horizontal" size="md" />
            </button>
          </div>

          {/* Primary Navigation — Tenor Sans */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8"
          >
            {NAV_LINKS.map((link) => {
              const isActive = currentRoute === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLinkClick(link.id)}
                  className={`relative py-1 font-label text-[10px] text-over-photo whitespace-nowrap shrink-0 transition-colors duration-500 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270] ${
                    isActive ? 'text-[#F3E2BE]' : 'text-[#E6DEC8]/90 hover:text-[#F7F2E8]'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-px bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE] transition-transform duration-500 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Single Primary CTA + Mobile Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleLinkClick('reserve')}
              className="hidden sm:inline-flex items-center justify-center gold-glow-btn px-6 py-2.5 text-[10px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reserve a Table
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#F7F2E8] hover:text-[#D6B270] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5 stroke-[1.25]" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#080605]/84 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute right-0 top-0 bottom-0 w-full max-w-xs glass-surface border-l border-[#D6B270]/22 flex flex-col justify-between p-8">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#D6B270]/20">
                <SavoreLogo variant="horizontal" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 flex items-center justify-center text-[#BFB5A4] hover:text-[#F7F2E8] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 stroke-[1.3]" />
                </button>
              </div>
              <nav className="mt-8 flex flex-col gap-4">
                {NAV_LINKS.map((link) => {
                  const isActive = currentRoute === link.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => handleLinkClick(link.id)}
                      className={`text-left font-heading text-2xl transition-colors duration-300 py-1 cursor-pointer ${
                        isActive ? 'text-[#F3E2BE] italic' : 'text-[#F7F2E8]/85 hover:text-[#D6B270]'
                      }`}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-6 border-t border-[#D6B270]/20 space-y-4">
              <button
                type="button"
                onClick={() => handleLinkClick('reserve')}
                className="w-full gold-glow-btn py-3.5 px-6 text-[10px] cursor-pointer"
              >
                Reserve a Table
              </button>
              <p className="font-label text-[9px] text-[#BFB5A4] text-center">
                Tue – Sun · Lunch &amp; Dinner
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
