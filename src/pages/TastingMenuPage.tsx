import { useState } from 'react';
import { ArrowRight, Wine } from 'lucide-react';
import { CLASSIC_TASTING_COURSES, VEG_TASTING_COURSES } from '../data/restaurantData';
import { SafeImage } from '../components/SafeImage';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface TastingMenuPageProps {
  onReserveChefsTable: () => void;
}

const BASE_PRICE = 185;
const WINE_PAIRING_ADDON = 95;
const ELIXIR_PAIRING_ADDON = 55;

export function TastingMenuPage({ onReserveChefsTable }: TastingMenuPageProps) {
  const [journey, setJourney] = useState<'classic' | 'vegetarian'>('classic');
  const [pairingMode, setPairingMode] = useState<'none' | 'wine' | 'elixir'>('wine');
  const { isRevealed } = useScrollReveal(journey);
  const rev = (id: string) => (isRevealed(id) ? 'is-visible' : '');

  const courses = journey === 'classic' ? CLASSIC_TASTING_COURSES : VEG_TASTING_COURSES;
  const addonPrice =
    pairingMode === 'wine'
      ? WINE_PAIRING_ADDON
      : pairingMode === 'elixir'
        ? ELIXIR_PAIRING_ADDON
        : 0;
  const totalPerGuest = BASE_PRICE + addonPrice;

  return (
    <div className="page-enter pt-20">
      {/* Editorial Hero */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-16 lg:py-24 border-b border-[#D6B270]/16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-7 space-y-4">
            <p className="hero-stagger-1 font-script text-[32px] leading-[1.45] text-[#D6B270]">
              Ambrosia · Winter 2026
            </p>
            <h1 className="hero-stagger-2 font-heading text-[clamp(2.6rem,5vw,4.3rem)] leading-[1.08] text-[#F7F2E8]">
              Seven-Course <em className="italic text-[#F3E2BE]">Tasting Journey</em>
            </h1>
            <div className="gold-rule-tapered max-w-xs cine-rule-draw is-visible" />
            <p className="hero-stagger-3 font-body text-[14.5px] text-[#BFB5A4] leading-[1.82] max-w-2xl">
              An unhurried two-and-a-half-hour procession through coastal broths, live-fire embers, heirloom grain, and Mysore cacao. Offered in both Classic Hearth and Botanical Vegetarian editions.
            </p>
          </div>

          {/* Interactive Controls & Dynamic Price */}
          <div className="lg:col-span-5 glass-surface rounded-[1px] p-7 sm:p-9 space-y-6">
            <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-[#D6B270]/16">
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4]">Tasting Experience</p>
                <p className="font-heading text-2xl italic text-[#F3E2BE] mt-0.5">
                  {journey === 'classic' ? 'Classic Hearth' : 'Vegetarian Botanical'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-4xl font-normal text-[#F7F2E8] tabular-nums">
                  ${totalPerGuest}
                </p>
                <p className="font-label text-[9px] text-[#BFB5A4] mt-0.5">Per Guest</p>
              </div>
            </div>

            {/* Journey Switch */}
            <div className="space-y-2.5">
              <p className="font-label text-[9px] text-[#BFB5A4]">Menu Edition</p>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0908]/80 border border-[#D6B270]/20 rounded-[1px]">
                <button
                  type="button"
                  onClick={() => setJourney('classic')}
                  className={`font-label py-2.5 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer ${
                    journey === 'classic'
                      ? 'bg-[#D6B270] text-[#0B0908]'
                      : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                  }`}
                >
                  Classic Hearth
                </button>
                <button
                  type="button"
                  onClick={() => setJourney('vegetarian')}
                  className={`font-label py-2.5 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer ${
                    journey === 'vegetarian'
                      ? 'bg-[#D6B270] text-[#0B0908]'
                      : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                  }`}
                >
                  Vegetarian
                </button>
              </div>
            </div>

            {/* Pairing Add-on Switch */}
            <div className="space-y-2.5">
              <p className="font-label text-[9px] text-[#BFB5A4]">Optional Beverage Flight</p>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0908]/80 border border-[#D6B270]/20 rounded-[1px]">
                {(
                  [
                    ['none', 'None'],
                    ['elixir', 'Elixirs +$55'],
                    ['wine', 'Wine +$95'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPairingMode(id)}
                    className={`font-label py-2.5 px-1 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer whitespace-nowrap ${
                      pairingMode === id
                        ? 'bg-[#9A6B2F]/45 text-[#F3E2BE] border border-[#D6B270]/45'
                        : 'text-[#BFB5A4] hover:text-[#F7F2E8] border border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onReserveChefsTable}
              className="w-full gold-glow-btn py-4 px-6 text-[10px] inline-flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>Reserve the Chef’s Table</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.4]" />
            </button>
          </div>
        </div>
      </section>

      {/* Alternating Vertical Course Progression */}
      <section className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 py-24 lg:py-32 space-y-28 lg:space-y-36">
        {courses.map((course, idx) => {
          const isEven = idx % 2 === 1;
          const activePairing =
            pairingMode === 'wine'
              ? course.winePairing
              : pairingMode === 'elixir'
                ? course.elixirPairing
                : null;

          const courseRevealId = `course-${journey}-${course.number}`;
          const courseRev = rev(courseRevealId);

          return (
            <article
              key={`${journey}-${course.number}`}
              data-reveal-id={courseRevealId}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center"
            >
              <div
                className={`lg:col-span-6 ${isEven ? 'lg:order-2' : 'lg:order-1'}`}
              >
                <div className="relative group aspect-[4/3] card-gold-border p-3">
                  <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
                  <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />
                  <div className={`relative w-full h-full overflow-hidden rounded-[1px] warm-vignette cine-media-settle ${courseRev}`}>
                    <SafeImage
                      src={course.image}
                      alt={course.title}
                      objectPosition={course.imagePosition}
                      className="luxury-img-zoom"
                    />
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-6 space-y-5 ${
                  isEven ? 'lg:order-1 lg:pr-8' : 'lg:order-2 lg:pl-8'
                }`}
              >
                <div className={`flex items-center gap-4 chapter-reveal ${courseRev}`}>
                  <span className="font-display text-3xl text-[#D6B270]/85 tabular-nums leading-none">
                    {course.number}
                  </span>
                  <span className={`h-px w-10 bg-[#D6B270]/45 cine-rule-draw ${courseRev}`} />
                  <span className="font-label text-[10px] text-[#BFB5A4]">
                    {course.subtitle}
                  </span>
                </div>

                <h2 className={`font-script text-4xl sm:text-[46px] text-[#F7F2E8] leading-[1.38] chapter-reveal chapter-delay-1 ${courseRev}`}>
                  {course.title}
                </h2>

                <p className={`font-body text-[14.5px] text-[#BFB5A4] leading-[1.82] chapter-reveal chapter-delay-2 ${courseRev}`}>
                  {course.description}
                </p>

                {course.allergens.length > 0 && (
                  <p className={`font-label text-[9px] text-[#BFB5A4]/75 chapter-reveal chapter-delay-2 ${courseRev}`}>
                    Contains · {course.allergens.join(' / ')}
                  </p>
                )}

                {activePairing && (
                  <div className={`pt-5 border-t border-[#D6B270]/16 flex items-start gap-3 chapter-reveal chapter-delay-3 ${courseRev}`}>
                    <Wine className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                    <div>
                      <p className="font-label text-[9px] text-[#D6B270]">
                        {pairingMode === 'wine' ? 'Sommelier Accord' : 'Botanical Elixir Accord'}
                      </p>
                      <p className="font-heading italic text-[18px] text-[#F3E2BE] mt-1 leading-[1.5]">
                        {activePairing}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {/* Final Call to Action */}
        <div
          data-reveal-id="tasting-cta"
          className={`pt-16 border-t border-[#D6B270]/16 text-center space-y-6 max-w-2xl mx-auto chapter-reveal ${rev('tasting-cta')}`}
        >
          <p className="font-script text-[34px] leading-[1.45] text-[#D6B270]">
            Carpe Noctem
          </p>
          <h2 className="font-heading text-4xl sm:text-5xl text-[#F7F2E8]">
            Join us beside the <em className="italic text-[#F3E2BE]">live hearth</em>
          </h2>
          <p className="font-body text-[14.5px] text-[#BFB5A4] leading-[1.8]">
            Our Open Hearth Counter seats eight guests nightly at Savoré with direct views of every ember-finished course. Dietary accommodations honored with 48 hours notice.
          </p>
          <div className="pt-3">
            <button
              type="button"
              onClick={onReserveChefsTable}
              className="gold-glow-btn px-9 py-4 text-[10px] cursor-pointer"
            >
              Reserve the Chef’s Table · ${totalPerGuest} / Guest
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
