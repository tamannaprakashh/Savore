import { ArrowRight } from 'lucide-react';
import { ASSETS, CULINARY_MASTERS, MILESTONES } from '../data/restaurantData';
import { ChefProfile, PageRoute } from '../types';
import { SafeImage } from '../components/SafeImage';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface AboutPageProps {
  onNavigate: (route: PageRoute) => void;
  onInspectChef: (chef: ChefProfile) => void;
}

export function AboutPage({ onNavigate, onInspectChef }: AboutPageProps) {
  const { isRevealed } = useScrollReveal('about');
  const rev = (id: string) => (isRevealed(id) ? 'is-visible' : '');

  return (
    <div className="page-enter pt-20">
      {/* Hero Banner */}
      <section className="relative h-[58vh] min-h-[420px] max-h-[600px] flex items-end overflow-hidden border-b border-[#D6B270]/16">
        <div
          data-reveal-id="about-hero"
          className={`absolute inset-0 cine-media-settle is-visible`}
        >
          <SafeImage
            src={ASSETS.heroDining}
            alt="The candlelit salon inside Savoré"
            objectPosition="72% 45%"
            loading="eager"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908] via-[#0B0908]/48 to-[#0B0908]/28" />
        </div>
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pb-16 space-y-3">
          <p className="hero-stagger-1 font-label text-[10px] text-[#D6B270]">
            Meraki · Our Story
          </p>
          <h1 className="hero-stagger-2 font-script text-[clamp(3.3rem,6vw,5.4rem)] text-[#F3E2BE] max-w-3xl leading-[1.35]">
            Rooted in heirloom craft, tempered by candlelight
          </h1>
          <div className="hero-stagger-3 gold-rule-tapered max-w-xs" />
        </div>
      </section>

      {/* Meet the Culinary Masters — 4 Photorealistic Editorial Portraits */}
      <section className="bg-[#0E0B09] border-b border-[#D6B270]/16 py-24 lg:py-32">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
          <div data-reveal-id="about-chefs-head" className="max-w-3xl mb-16 space-y-3">
            <p className={`chapter-reveal ${rev('about-chefs-head')} font-label text-[10px] text-[#D6B270]`}>
              Sine Qua Non · Culinary Visionaries
            </p>
            <h2 className={`chapter-reveal chapter-delay-1 ${rev('about-chefs-head')} font-script text-[clamp(3.2rem,5.4vw,4.9rem)] text-[#F3E2BE] leading-[1.38]`}>
              Meet the Culinary Masters
            </h2>
            <div className={`gold-rule-tapered max-w-[180px] cine-rule-draw ${rev('about-chefs-head')}`} />
            <p className={`chapter-reveal chapter-delay-2 ${rev('about-chefs-head')} font-body text-[18px] text-[#BFB5A4] leading-[1.78] max-w-2xl`}>
              Four distinct voices guiding our open hearth, delicate reductions, pastry atelier, and subterranean wine vault. Select any portrait to explore their full story, awards, and culinary philosophy.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {CULINARY_MASTERS.map((chef, idx) => (
              <button
                key={chef.id}
                type="button"
                data-reveal-id={`chef-card-${idx}`}
                onClick={() => onInspectChef(chef)}
                style={{ transitionDelay: `${idx * 110}ms` }}
                className={`group text-left card-gold-border flex flex-col overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270] chapter-reveal ${rev(`chef-card-${idx}`)}`}
              >
                {/* Photorealistic 3:4 Editorial Portrait */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0B0908] warm-vignette">
                  <div className={`w-full h-full cine-media-settle ${rev(`chef-card-${idx}`)}`}>
                    <SafeImage
                      src={chef.portrait}
                      alt={`${chef.name} — ${chef.role}`}
                      objectPosition={chef.portraitPosition ?? '50% 16%'}
                      loading="lazy"
                      className="luxury-img-zoom"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908]/90 via-[#0B0908]/18 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <p className="font-label text-[9px] text-[#D6B270]">
                      {chef.discipline}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 flex flex-col justify-between flex-1 w-full gap-5">
                  <div className="space-y-2">
                    <h3 className="font-script text-[32px] text-[#F3E2BE] group-hover:text-[#F7F2E8] transition-colors duration-500 leading-[1.3]">
                      {chef.name}
                    </h3>
                    <p className="font-label text-[9px] text-[#D6B270]">
                      {chef.role}
                    </p>
                    <p className="font-body text-[16px] text-[#BFB5A4] leading-[1.68] pt-1">
                      {chef.shortBio}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#D6B270]/16 space-y-2 w-full">
                    <p className="font-body italic text-[15px] text-[#F7F2E8]/85 line-clamp-1">
                      Signature: {chef.signatureDish}
                    </p>
                    <span className="font-label inline-flex items-center gap-2 text-[9px] text-[#D6B270] group-hover:text-[#F3E2BE] transition-colors">
                      <span>Read Full Portrait</span>
                      <ArrowRight className="w-3 h-3 stroke-[1.35]" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Provenance Story */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-24 lg:py-32">
        <div
          data-reveal-id="about-provenance"
          className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-stretch"
        >
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-center">
            <p className={`chapter-reveal ${rev('about-provenance')} font-label text-[10px] text-[#D6B270]`}>
              From Estate to Table
            </p>
            <h2 className={`chapter-reveal chapter-delay-1 ${rev('about-provenance')} font-script text-[clamp(3rem,4.8vw,4.5rem)] text-[#F3E2BE] leading-[1.38]`}>
              Direct estates, wild wood, unhurried craft
            </h2>
            <p className={`chapter-reveal chapter-delay-2 ${rev('about-provenance')} font-body text-[18px] text-[#BFB5A4] leading-[1.8]`}>
              We partner directly with small family cooperatives across France, India, and Northern California. Pampore saffron threads are harvested by hand at dawn each autumn; single-origin Malabar peppercorns arrive sun-dried on burlap; pasture-raised lamb comes exclusively from coastal hills.
            </p>
            <p className={`chapter-reveal chapter-delay-3 ${rev('about-provenance')} font-body text-[18px] text-[#BFB5A4] leading-[1.8]`}>
              Our custom stone hearth burns seasoned applewood and white oak rather than gas. The fluctuating warmth of fading coals—sometimes searing at 450°C, sometimes holding a gentle glow at 90°C—dictates the rhythm of every marinade, slow-braise, and blistered sourdough flatbread.
            </p>

            <div className={`gold-rule-tapered my-2 cine-rule-draw ${rev('about-provenance')}`} />

            <div className={`chapter-reveal chapter-delay-4 ${rev('about-provenance')} grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2`}>
              <div>
                <h3 className="font-script text-[32px] text-[#F3E2BE] mb-1 leading-[1.3]">
                  Heritage Aromatics
                </h3>
                <p className="font-body text-[16px] text-[#BFB5A4] leading-[1.7]">
                  Whole roasted in small cast-iron pans every afternoon to preserve delicate floral oils.
                </p>
              </div>
              <div>
                <h3 className="font-script text-[32px] text-[#F3E2BE] mb-1 leading-[1.3]">
                  Living Embers
                </h3>
                <p className="font-body text-[16px] text-[#BFB5A4] leading-[1.7]">
                  No artificial smoke—only cured fruitwood embers and traditional clay vessel sealing.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative group h-[420px] lg:h-full lg:min-h-[540px] border border-[#D6B270]/22 p-3 bg-[#16120F]/60">
              <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
              <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />
              <div className={`relative w-full h-full overflow-hidden warm-vignette cine-media-settle ${rev('about-provenance')}`}>
                <SafeImage
                  src={ASSETS.tandoorLamb}
                  alt="Heritage lamb rack finished over open wood fire"
                  className="luxury-img-zoom"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Milestones */}
      <section className="max-w-[1000px] mx-auto px-6 sm:px-10 py-20 lg:py-32 border-t border-[#D6B270]/16">
        <div data-reveal-id="about-milestones-head" className="text-center space-y-3 mb-20">
          <p className={`chapter-reveal ${rev('about-milestones-head')} font-label text-[10px] text-[#D6B270]`}>
            House History
          </p>
          <h2 className={`chapter-reveal chapter-delay-1 ${rev('about-milestones-head')} font-script text-[clamp(3rem,5vw,4.6rem)] text-[#F3E2BE] leading-[1.38]`}>
            Key Milestones
          </h2>
          <div className={`gold-rule-tapered max-w-xs mx-auto pt-2 cine-rule-draw ${rev('about-milestones-head')}`} />
        </div>

        <div className="relative pl-8 sm:pl-12 space-y-14 before:content-[''] before:absolute before:left-[7px] sm:before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[#D6B270]/55 before:via-[#D6B270]/22 before:to-transparent">
          {MILESTONES.map((item, idx) => (
            <div
              key={item.year}
              data-reveal-id={`milestone-${idx}`}
              style={{ transitionDelay: `${Math.min(idx * 90, 360)}ms` }}
              className={`relative chapter-reveal ${rev(`milestone-${idx}`)}`}
            >
              <span
                aria-hidden="true"
                className="absolute -left-8 sm:-left-12 top-2 w-[15px] h-[15px] sm:w-[23px] sm:h-[23px] flex items-center justify-center bg-[#0B0908]"
              >
                <span className="w-1.5 h-1.5 rotate-45 bg-[#D6B270]" />
              </span>
              <p className="font-display text-sm tracking-[0.16em] text-[#D6B270] tabular-nums mb-1">
                {item.year}
              </p>
              <h3 className="font-script text-[36px] text-[#F3E2BE] leading-[1.3] mb-1.5">
                {item.title}
              </h3>
              <p className="font-body text-[17.5px] text-[#BFB5A4] leading-[1.78] max-w-2xl">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        <div
          data-reveal-id="about-cta"
          className={`mt-24 pt-14 border-t border-[#D6B270]/16 flex flex-col sm:flex-row items-center justify-between gap-8 chapter-reveal ${rev('about-cta')}`}
        >
          <div className="text-center sm:text-left">
            <h3 className="font-script text-[40px] text-[#F3E2BE] leading-[1.3]">
              Experience the House Firsthand
            </h3>
            <p className="font-body text-[17px] text-[#BFB5A4] mt-1 leading-[1.7]">
              Explore our Table &amp; View Gallery or reserve your preferred candlelit view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="btn-editorial-outline px-7 py-4 text-[10px] cursor-pointer whitespace-nowrap"
            >
              Explore Views
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reserve')}
              className="gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
            >
              <span>Reserve a Table</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
