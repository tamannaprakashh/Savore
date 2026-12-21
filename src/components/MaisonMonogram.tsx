interface MaisonMonogramProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
}

interface SavoreLogoProps {
  variant?: 'stacked' | 'horizontal';
  size?: 'sm' | 'md' | 'lg' | 'intro';
  showSubtitle?: boolean;
  subtitle?: string;
  animated?: boolean;
  className?: string;
}

/**
 * Bespoke interlocking hairline diamond & oval crest cradling a stylized
 * calligraphic "S" monogram with balanced four-point star accents at top and bottom.
 */
export function MaisonMonogram({
  className = '',
  size = 'md',
  animated = false,
}: MaisonMonogramProps) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
        ? 'w-14 h-14'
        : size === 'xl'
          ? 'w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36'
          : 'w-10 h-10';

  const strokeScale = size === 'xl' ? 0.72 : size === 'lg' ? 0.95 : 1.1;

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {/* Outer delicate diamond hairline */}
        <path
          d="M50 6 L92 50 L50 94 L8 50 Z"
          stroke="rgba(214, 178, 112, 0.72)"
          strokeWidth={strokeScale}
          strokeLinejoin="miter"
          pathLength={1}
          className={animated ? 'intro-draw-diamond' : undefined}
        />

        {/* Interlocking fine inner diamond */}
        <path
          d="M50 15 L83 50 L50 85 L17 50 Z"
          stroke="rgba(243, 226, 190, 0.28)"
          strokeWidth={strokeScale * 0.72}
          pathLength={1}
          className={animated ? 'intro-draw-inner' : undefined}
        />

        {/* Interlocking vertical oval crest */}
        <ellipse
          cx="50"
          cy="50"
          rx="23"
          ry="36"
          stroke="rgba(243, 226, 190, 0.5)"
          strokeWidth={strokeScale * 0.85}
          pathLength={1}
          className={animated ? 'intro-draw-oval' : undefined}
        />

        {/* Top 4-point star/diamond accent */}
        <path
          d="M50 0.5 L51.7 4.3 L55.5 6 L51.7 7.7 L50 11.5 L48.3 7.7 L44.5 6 L48.3 4.3 Z"
          fill="#F3E2BE"
          className={animated ? 'intro-star-accent' : undefined}
        />

        {/* Bottom 4-point star/diamond accent */}
        <path
          d="M50 88.5 L51.7 92.3 L55.5 94 L51.7 95.7 L50 99.5 L48.3 95.7 L44.5 94 L48.3 92.3 Z"
          fill="#F3E2BE"
          className={animated ? 'intro-star-accent' : undefined}
        />

        {/* Balanced left & right micro diamond accents */}
        <polygon
          points="8,48.2 9.8,50 8,51.8 6.2,50"
          fill="#D6B270"
          className={animated ? 'intro-star-accent' : undefined}
        />
        <polygon
          points="92,48.2 93.8,50 92,51.8 90.2,50"
          fill="#D6B270"
          className={animated ? 'intro-star-accent' : undefined}
        />

        {/* Graceful stylized calligraphic "S" monogram */}
        <path
          d="M58.5 34.5 C57.2 30.8 53.6 28.8 49.4 29.2 C43.8 29.7 39.8 33.6 40.3 38.6 C40.8 43.2 45.2 45.8 50.4 48.2 C55.9 50.8 60.4 53.8 60.2 59.8 C60 66.2 54.4 70.8 47.6 70.5 C42.6 70.3 38.8 67.6 37.8 63.4"
          stroke="#F3E2BE"
          strokeWidth={size === 'xl' ? 2.1 : size === 'lg' ? 2.5 : 3}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className={animated ? 'intro-draw-s' : undefined}
        />

        {/* Delicate calligraphic flourish terminals on the "S" */}
        <path
          d="M58.5 34.5 C59.8 36.4 61.9 36.6 63.1 35.1"
          stroke="rgba(214, 178, 112, 0.85)"
          strokeWidth={size === 'xl' ? 1.1 : 1.4}
          strokeLinecap="round"
          pathLength={1}
          className={animated ? 'intro-draw-flourish' : undefined}
        />
        <path
          d="M37.8 63.4 C36.6 61.6 34.8 61.5 33.6 62.9"
          stroke="rgba(214, 178, 112, 0.85)"
          strokeWidth={size === 'xl' ? 1.1 : 1.4}
          strokeLinecap="round"
          pathLength={1}
          className={animated ? 'intro-draw-flourish' : undefined}
        />

        {/* Fine center dot flourish */}
        <circle
          cx="50"
          cy="19"
          r="0.9"
          fill="rgba(214, 178, 112, 0.72)"
          className={animated ? 'intro-star-accent' : undefined}
        />
        <circle
          cx="50"
          cy="81"
          r="0.9"
          fill="rgba(214, 178, 112, 0.72)"
          className={animated ? 'intro-star-accent' : undefined}
        />
      </svg>
    </span>
  );
}

/**
 * Complete bespoke SAVORÉ logo combining the interlocking crest monogram,
 * wide-tracked Cinzel wordmark, and optional italic Cormorant Garamond micro-line.
 */
export function SavoreLogo({
  variant = 'horizontal',
  size = 'md',
  showSubtitle = false,
  subtitle = 'The Art of Unhurried Dining',
  animated = false,
  className = '',
}: SavoreLogoProps) {
  if (variant === 'stacked') {
    const monogramSize =
      size === 'intro' ? 'xl' : size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md';
    const wordmarkClasses =
      size === 'intro'
        ? 'text-[34px] sm:text-[46px] md:text-[54px] tracking-[0.28em]'
        : size === 'lg'
          ? 'text-[26px] sm:text-[30px] tracking-[0.26em]'
          : size === 'sm'
            ? 'text-lg tracking-[0.24em]'
            : 'text-2xl tracking-[0.26em]';
    const subtitleClasses =
      size === 'intro'
        ? 'text-[16px] sm:text-[18px] tracking-[0.08em]'
        : 'text-[13.5px] tracking-[0.06em]';

    return (
      <div className={`inline-flex flex-col items-center text-center select-none ${className}`}>
        <MaisonMonogram
          size={monogramSize}
          animated={animated}
          className={size === 'intro' ? 'mb-7 sm:mb-8' : 'mb-3.5'}
        />
        <span
          className={`font-display font-normal leading-none pl-[0.28em] ${wordmarkClasses} ${
            animated ? 'intro-wordmark-shimmer' : 'text-[#F7F2E8]'
          }`}
        >
          SAVORÉ
        </span>
        {showSubtitle && (
          <div
            className={`flex flex-col items-center ${
              size === 'intro' ? 'mt-5 sm:mt-6 w-56 sm:w-72' : 'mt-2.5 w-48'
            }`}
          >
            <div
              className={`h-px w-full bg-gradient-to-r from-transparent via-[#D6B270]/70 to-transparent ${
                animated ? 'intro-divider-expand' : ''
              }`}
              aria-hidden="true"
            />
            <span
              className={`font-heading italic text-[#BFB5A4] ${subtitleClasses} ${
                size === 'intro' ? 'mt-4' : 'mt-2'
              } ${animated ? 'intro-subtitle-reveal' : ''}`}
            >
              {subtitle}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Horizontal lockup for navbar & footer
  const monogramSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md';
  const wordmarkClasses =
    size === 'sm'
      ? 'text-lg tracking-[0.24em]'
      : size === 'lg'
        ? 'text-[24px] tracking-[0.28em]'
        : 'text-xl sm:text-[22px] tracking-[0.28em]';

  return (
    <span className={`inline-flex items-center gap-3.5 select-none ${className}`}>
      <MaisonMonogram
        size={monogramSize}
        animated={animated}
        className="transition-transform duration-700 group-hover:scale-105"
      />
      <span className="flex flex-col items-start leading-none">
        <span
          className={`font-display font-normal text-[#F7F2E8] group-hover:text-[#F3E2BE] transition-colors duration-500 ${wordmarkClasses}`}
        >
          SAVORÉ
        </span>
        {showSubtitle && (
          <span className="font-heading italic text-[12px] tracking-[0.06em] text-[#BFB5A4] mt-1">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
