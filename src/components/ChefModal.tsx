import { useEffect } from 'react';
import { Award, Sparkles, X } from 'lucide-react';
import { ChefProfile } from '../types';
import { SafeImage } from './SafeImage';

interface ChefModalProps {
  chef: ChefProfile | null;
  onClose: () => void;
  onReserveClick: () => void;
}

export function ChefModal({ chef, onClose, onReserveClick }: ChefModalProps) {
  useEffect(() => {
    if (!chef) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [chef, onClose]);

  if (!chef) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chef-modal-title"
    >
      {/* Existing frosted obsidian backdrop */}
      <div
        className="absolute inset-0 bg-[#080605]/86 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Sleek editorial chef portrait & story modal using exact existing palette */}
      <div className="modal-enter relative w-full max-w-4xl max-h-[90vh] overflow-y-auto glass-surface rounded-[1px] grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chef profile"
          className="absolute top-5 right-5 z-10 w-10 h-10 flex items-center justify-center bg-[#0B0908]/80 border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors duration-500 cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.35]" />
        </button>

        {/* Left Portrait Column */}
        <div className="md:col-span-5 relative min-h-[340px] md:min-h-[560px] bg-[#0B0908] warm-vignette">
          <SafeImage
            src={chef.portrait}
            alt={`${chef.name} — ${chef.role}`}
            objectPosition={chef.portraitPosition ?? '50% 16%'}
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908]/90 via-transparent to-[#0B0908]/18 pointer-events-none" />
          <div className="absolute bottom-5 left-6 right-6 space-y-1">
            <p className="font-label text-[9px] text-[#D6B270]">{chef.tenure}</p>
            <p className="font-body text-[15px] italic text-[#F7F2E8]/90">{chef.discipline}</p>
          </div>
        </div>

        {/* Right Editorial Biography Column */}
        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
          <div className="space-y-5">
            <div className="pr-10 space-y-1">
              <p className="font-label text-[10px] text-[#D6B270]">{chef.role}</p>
              <h2
                id="chef-modal-title"
                className="font-script text-[42px] sm:text-[50px] text-[#F3E2BE] leading-[1.35]"
              >
                {chef.name}
              </h2>
            </div>

            <blockquote className="font-body italic text-[20px] text-[#F7F2E8] leading-[1.6] pb-1">
              {chef.quote}
            </blockquote>

            <div className="gold-rule-tapered" />

            <p className="font-body text-[17px] text-[#BFB5A4] leading-[1.78]">
              {chef.fullStory}
            </p>

            <div className="grid grid-cols-1 gap-5 pt-4 border-t border-[#D6B270]/16">
              <div>
                <h3 className="font-label text-[9px] text-[#D6B270] mb-1.5 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 stroke-[1.3]" />
                  <span>Culinary Philosophy</span>
                </h3>
                <p className="font-body italic text-[17px] text-[#F3E2BE] leading-[1.6]">
                  {chef.philosophy}
                </p>
              </div>

              <div>
                <h3 className="font-label text-[9px] text-[#D6B270] mb-1.5">
                  Signature Creation
                </h3>
                <p className="font-body text-[17px] text-[#F7F2E8]">
                  {chef.signatureDish}
                </p>
              </div>

              <div className="pt-4 border-t border-[#D6B270]/16">
                <h3 className="font-label text-[9px] text-[#D6B270] mb-2.5 flex items-center gap-2">
                  <Award className="w-3.5 h-3.5 stroke-[1.3]" />
                  <span>Honors &amp; Recognition</span>
                </h3>
                <ul className="space-y-1.5 font-body text-[16px] text-[#BFB5A4]">
                  {chef.awards.map((award) => (
                    <li key={award} className="flex items-start gap-2.5">
                      <span className="text-[#D6B270] text-[10px] mt-1.5" aria-hidden="true">◆</span>
                      <span>{award}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#D6B270]/16">
            <span className="font-body italic text-[15px] text-[#BFB5A4]">
              Meraki · Savoré Brigade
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
