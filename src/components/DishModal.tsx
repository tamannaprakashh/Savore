import { useEffect } from 'react';
import { Flame, Wine, X } from 'lucide-react';
import { Dish, SpiceLevel } from '../types';
import { SafeImage } from './SafeImage';

interface DishModalProps {
  dish: Dish | null;
  onClose: () => void;
  onReserveClick: () => void;
}

const SPICE_COUNT: Record<SpiceLevel, number> = {
  None: 0,
  Mild: 1,
  Medium: 2,
  Bold: 3,
};

export function DishModal({ dish, onClose, onReserveClick }: DishModalProps) {
  useEffect(() => {
    if (!dish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  const activeFlames = SPICE_COUNT[dish.spiceLevel];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      {/* Frosted Smoked Obsidian backdrop */}
      <div
        className="absolute inset-0 bg-[#080605]/86 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Silky fade-and-scale smoked obsidian glass modal */}
      <div className="modal-enter relative w-full max-w-4xl max-h-[90vh] overflow-y-auto glass-surface rounded-[1px] grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dish details"
          className="absolute top-5 right-5 z-10 w-10 h-10 flex items-center justify-center bg-[#0B0908]/80 border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors duration-500 cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.35]" />
        </button>

        {/* Left Split High-Contrast Image */}
        <div className="md:col-span-5 relative min-h-[270px] md:min-h-[520px] bg-[#0B0908] warm-vignette">
          <SafeImage
            src={dish.image}
            alt={dish.name}
            objectPosition={dish.imagePosition}
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908]/88 via-transparent to-[#0B0908]/20 pointer-events-none" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center gap-2 font-label text-[9px] text-[#F3E2BE]">
            {dish.dietary.map((tag, i) => (
              <span key={tag} className="inline-flex items-center gap-2">
                {i > 0 && <span className="text-[#D6B270]/55" aria-hidden="true">·</span>}
                <span className={tag === 'Signature' ? 'text-[#F3E2BE]' : 'text-[#F7F2E8]/85'}>
                  {tag}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Right Culinary Story Column */}
        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-4 pr-10">
              <p className="font-label text-[10px] text-[#D6B270]">{dish.category}</p>
              <span className="font-heading text-2xl font-normal text-[#F3E2BE] tabular-nums tracking-[0.04em]">
                ${dish.price}
              </span>
            </div>

            <div className="space-y-1">
              {dish.dietary.includes('Signature') && (
                <p className="font-script text-[28px] leading-[1.45] text-[#D6B270]">
                  House Signature
                </p>
              )}
              <h2
                id="dish-modal-title"
                className="font-script text-4xl sm:text-[46px] text-[#F7F2E8] leading-[1.35]"
              >
                {dish.name}
              </h2>
            </div>

            <p className="font-body text-[14px] text-[#BFB5A4] leading-[1.82]">{dish.story}</p>

            <div className="gold-rule-tapered" />

            <div>
              <h3 className="font-label text-[10px] text-[#D6B270] mb-2">Tasting Notes</h3>
              <p className="font-heading text-[19px] text-[#F7F2E8] italic leading-[1.55]">
                {dish.tastingNotes}
              </p>
            </div>

            <div className="pt-5 border-t border-[#D6B270]/16">
              <h3 className="font-label text-[10px] text-[#D6B270] mb-2">Key Ingredients</h3>
              <p className="font-body text-[13.5px] text-[#BFB5A4] leading-[1.78]">
                {dish.ingredients.join(' · ')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#D6B270]/16">
              <div>
                <h3 className="font-label text-[10px] text-[#BFB5A4] mb-2.5">Warmth &amp; Spice</h3>
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3].map((level) => (
                      <Flame
                        key={level}
                        className={`w-3.5 h-3.5 ${
                          level <= activeFlames
                            ? 'text-[#D6B270] fill-[#D6B270]/30'
                            : 'text-[#F7F2E8]/20'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-body text-[13.5px] text-[#F7F2E8]">{dish.spiceLevel}</span>
                </div>
              </div>

              <div>
                <h3 className="font-label text-[10px] text-[#BFB5A4] mb-2.5">Allergens</h3>
                <p className="font-body text-[13.5px] text-[#F7F2E8]">
                  {dish.allergens.length > 0 ? dish.allergens.join(' · ') : 'None declared'}
                </p>
              </div>
            </div>

            <div className="p-5 bg-[#0B0908]/68 border border-[#D6B270]/22 flex items-start gap-3.5">
              <Wine className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.35]" />
              <div>
                <p className="font-label text-[9px] text-[#D6B270] mb-1">Sommelier Accord</p>
                <p className="font-heading italic text-[18px] text-[#F3E2BE] leading-[1.45]">
                  {dish.pairing}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#D6B270]/16">
            <span className="font-heading text-[15px] italic text-[#BFB5A4]">
              Dine-in only · Seasonal availability
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReserveClick();
              }}
              className="gold-glow-btn px-7 py-3 text-[10px] cursor-pointer whitespace-nowrap"
            >
              Reserve a Table
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
