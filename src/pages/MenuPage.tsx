import { useMemo, useState } from 'react';
import { Flame, RotateCcw } from 'lucide-react';
import { DIETARY_FILTERS, DISHES, MENU_CATEGORIES } from '../data/restaurantData';
import { Dish, MenuCategory, SpiceLevel } from '../types';
import { SafeImage } from '../components/SafeImage';

interface MenuPageProps {
  onInspectDish: (dish: Dish) => void;
  initialCategory?: MenuCategory;
  initialDietary?: (typeof DIETARY_FILTERS)[number];
}

const SPICE_DOTS: Record<SpiceLevel, number> = {
  None: 0,
  Mild: 1,
  Medium: 2,
  Bold: 3,
};

export function MenuPage({
  onInspectDish,
  initialCategory = 'All',
  initialDietary = 'All',
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>(initialCategory);
  const [selectedDiet, setSelectedDiet] =
    useState<(typeof DIETARY_FILTERS)[number]>(initialDietary);

  const filteredDishes = useMemo(() => {
    return DISHES.filter((dish) => {
      const matchCategory = selectedCategory === 'All' || dish.category === selectedCategory;
      const matchDiet =
        selectedDiet === 'All' || dish.dietary.includes(selectedDiet);
      return matchCategory && matchDiet;
    });
  }, [selectedCategory, selectedDiet]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedDiet('All');
  };

  return (
    <div className="page-enter pt-20">
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-20 lg:py-28">
        {/* Editorial Header */}
        <div className="max-w-3xl space-y-4 pb-12">
          <p className="font-script text-[32px] leading-[1.45] text-[#D6B270]">
            Ambrosia · Seasonal Menu
          </p>
          <h1 className="font-heading text-[clamp(2.6rem,5.2vw,4.3rem)] leading-[1.08] text-[#F7F2E8]">
            The Seasonal <em className="italic text-[#F3E2BE]">Menu</em>
          </h1>
          <div className="gold-rule-tapered max-w-xs" />
          <p className="font-body text-[14.5px] text-[#BFB5A4] leading-[1.82] max-w-2xl">
            Composed strictly for candlelit dining. Select any dish to inspect its provenance story, tasting notes, warmth profile, allergens, and sommelier accord.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="py-8 border-y border-[#D6B270]/16 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div
            className="flex flex-wrap items-center gap-2.5"
            role="tablist"
            aria-label="Filter menu by category"
          >
            {MENU_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`font-label px-4 py-2 text-[9px] border transition-colors duration-400 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#D6B270] text-[#0B0908] border-[#D6B270]'
                      : 'bg-transparent text-[#BFB5A4] border-[#D6B270]/22 hover:border-[#F3E2BE] hover:text-[#F7F2E8]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="font-label text-[9px] text-[#BFB5A4]">Dietary</span>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#16120F]/75 border border-[#D6B270]/20">
              {DIETARY_FILTERS.map((diet) => {
                const isActive = selectedDiet === diet;
                return (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => setSelectedDiet(diet)}
                    className={`font-label px-3 py-1.5 text-[9px] transition-colors duration-400 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#9A6B2F] text-[#F7F2E8]'
                        : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                    }`}
                  >
                    {diet}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result Count */}
        <div className="mt-8 mb-10 flex items-center justify-between font-body text-[13px] text-[#BFB5A4]">
          <p className="tabular-nums">
            Showing {filteredDishes.length} {filteredDishes.length === 1 ? 'creation' : 'creations'}
            {selectedCategory !== 'All' ? ` · ${selectedCategory}` : ''}
            {selectedDiet !== 'All' ? ` · ${selectedDiet}` : ''}
          </p>
          {(selectedCategory !== 'All' || selectedDiet !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-label text-[9px] inline-flex items-center gap-1.5 text-[#D6B270] hover:text-[#F3E2BE] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {/* Dish Grid */}
        {filteredDishes.length === 0 ? (
          <div className="py-24 text-center glass-surface space-y-5">
            <h2 className="font-heading text-3xl text-[#F7F2E8]">No matching creations</h2>
            <p className="font-body text-[14px] text-[#BFB5A4]">
              Adjust your dietary selection or browse the full seasonal menu.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="gold-glow-btn px-7 py-3 text-[10px] cursor-pointer"
            >
              Show Full Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredDishes.map((dish) => {
              const spiceCount = SPICE_DOTS[dish.spiceLevel];
              const isSignature = dish.dietary.includes('Signature');

              return (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => onInspectDish(dish)}
                  className="group text-left card-gold-border flex flex-col overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0908] warm-vignette">
                    <SafeImage
                      src={dish.image}
                      alt={dish.name}
                      objectPosition={dish.imagePosition}
                      className="luxury-img-zoom"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-24 scrim-bottom pointer-events-none" />
                    <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between font-label text-[9px]">
                      <span className="text-[#F7F2E8]/95 text-over-photo">{dish.category}</span>
                      {isSignature && (
                        <span className="text-[#F3E2BE] text-over-photo">Signature</span>
                      )}
                    </div>
                  </div>

                  <div className="p-7 flex flex-col justify-between flex-1 w-full gap-5">
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-script text-[30px] text-[#F7F2E8] group-hover:text-[#F3E2BE] transition-colors duration-500 leading-[1.35]">
                          {dish.name}
                        </h2>
                        <span className="font-heading text-xl text-[#D6B270] tabular-nums shrink-0">
                          ${dish.price}
                        </span>
                      </div>
                      <p className="font-body text-[13px] text-[#BFB5A4] leading-[1.72] line-clamp-2">
                        {dish.shortNote}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#D6B270]/16 flex items-center justify-between w-full">
                      <span className="font-label text-[9px] text-[#BFB5A4]">
                        {dish.primaryDiet}
                      </span>
                      <div className="flex items-center gap-3">
                        {spiceCount > 0 && (
                          <span className="inline-flex items-center gap-0.5" title={`Warmth: ${dish.spiceLevel}`}>
                            {[1, 2, 3].map((lvl) => (
                              <Flame
                                key={lvl}
                                className={`w-3 h-3 ${
                                  lvl <= spiceCount
                                    ? 'text-[#D6B270] fill-[#D6B270]/30'
                                    : 'text-[#F7F2E8]/15'
                                }`}
                              />
                            ))}
                          </span>
                        )}
                        <span className="font-label text-[9px] text-[#D6B270] opacity-80 group-hover:opacity-100 transition-opacity duration-500">
                          Inspect →
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
