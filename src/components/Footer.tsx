import { Lock, RotateCcw } from 'lucide-react';
import { PageRoute } from '../types';
import { SavoreLogo } from './MaisonMonogram';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  onReplayIntro?: () => void;
}

export function Footer({ onNavigate, onReplayIntro }: FooterProps) {
  return (
    <footer className="bg-[#080605] border-t border-[#D6B270]/18 mt-auto">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-20 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-16 border-b border-[#D6B270]/16">
          {/* Brand Column */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="group inline-flex items-center gap-3.5 cursor-pointer"
            >
              <SavoreLogo
                variant="horizontal"
                size="md"
                showSubtitle
                subtitle="The Art of Unhurried Dining"
              />
            </button>
            <p className="font-body text-[13.5px] text-[#BFB5A4] leading-[1.78] max-w-xs">
              A Parisian-inspired house dedicated to candlelight, open-hearth craft, and unhurried evenings.
            </p>
          </div>

          {/* Navigation Mirror */}
          <div>
            <h3 className="font-label text-[10px] text-[#D6B270] mb-6">Explore</h3>
            <ul className="space-y-3 font-body text-[13.5px] text-[#BFB5A4]">
              {(
                [
                  ['home', 'Home'],
                  ['about', 'Our Story'],
                  ['menu', 'The Menu'],
                  ['tasting-menu', 'Seven-Course Tasting'],
                  ['gallery', 'Gallery'],
                  ['reserve', 'Reservations'],
                  ['contact', 'Hours & Contact'],
                ] as [PageRoute, string][]
              ).map(([route, label]) => (
                <li key={route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route)}
                    className="font-body hover:text-[#F3E2BE] transition-colors duration-500 cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h3 className="font-label text-[10px] text-[#D6B270] mb-6">Service Hours</h3>
            <div className="space-y-4 font-body text-[13.5px] text-[#BFB5A4] leading-[1.78]">
              <div>
                <p className="text-[#F7F2E8]">Tuesday – Sunday</p>
                <p className="tabular-nums">Lunch · 12:00 PM – 2:30 PM</p>
                <p className="tabular-nums">Dinner · 5:30 PM – 11:00 PM</p>
              </div>
              <div>
                <p className="text-[#F7F2E8]">Monday</p>
                <p className="italic font-heading text-[15px]">Closed for private curation</p>
              </div>
            </div>
          </div>

          {/* Address & Contact */}
          <div>
            <h3 className="font-label text-[10px] text-[#D6B270] mb-6">The Dining House</h3>
            <div className="space-y-3 font-body text-[13.5px] text-[#BFB5A4] leading-[1.78]">
              <p>
                24 Rue de la Lumière<br />
                Jackson Square, San Francisco<br />
                California 94111
              </p>
              <p>
                <a
                  href="tel:+14155550192"
                  className="hover:text-[#F3E2BE] transition-colors duration-500 tabular-nums"
                >
                  +1 (415) 555-0192
                </a>
              </p>
              <p>
                <a
                  href="mailto:concierge@savore.dining"
                  className="hover:text-[#F3E2BE] transition-colors duration-500"
                >
                  concierge@savore.dining
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Copyright + Discreet Staff Portal */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] font-body text-[#BFB5A4]">
          <p>© {new Date().getFullYear()} Savoré. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
            <span className="font-label text-[9px] text-[#BFB5A4]">Evening Attire Observed</span>
            {onReplayIntro && (
              <>
                <span aria-hidden="true" className="text-[#D6B270]/45">·</span>
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="font-label text-[9px] inline-flex items-center gap-1.5 text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors duration-500 cursor-pointer"
                  title="Restart from the opening intro"
                >
                  <RotateCcw className="w-3 h-3 stroke-[1.4]" />
                  <span>Replay Intro</span>
                </button>
              </>
            )}
            <span aria-hidden="true" className="text-[#D6B270]/45">·</span>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="font-label text-[9px] inline-flex items-center gap-1.5 text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors duration-500 cursor-pointer"
              title="Staff Portal & Executive Analytics"
            >
              <Lock className="w-3 h-3 stroke-[1.4]" />
              <span>Staff Portal</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
