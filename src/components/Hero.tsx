import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE } from '../data/products';

interface HeroProps {
  onShopNow: () => void;
  onExploreCustomBox: () => void;
}

interface ProofMetric {
  value?: string;
  label: string;
  sublabel: string;
}

const PROOF_METRICS: ProofMetric[] = [
  { value: '22 SKUs', label: 'Complete Range', sublabel: '400g bottles, 900g jars, BOGO & 4.5 kg bulk' },
  { value: 'ISO 22000', label: 'Certified Plant', sublabel: 'Hygienically packed in Panipat, Haryana' },
  { value: '5% GST', label: 'Direct Pricing', sublabel: 'Transparent MRP, retail & carton slabs' },
  { label: 'Traditional Recipes', sublabel: 'Whole spices, mustard oil & sun-cured produce' },
];

export function Hero({ onShopNow, onExploreCustomBox }: HeroProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-[#171918]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        {/* Balanced 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center py-2">
            <p className="text-xs font-medium tracking-wide text-[#007A6E] mb-4">
              Pachranga Agro Foods Pvt. Ltd. · Panipat, Haryana
            </p>
            <h1 className="font-display text-[clamp(2.5rem,4.4vw,3.9rem)] font-bold tracking-[-0.03em] leading-[1.04] text-[#171918] text-balance">
              Authentic Panipat pickles, packed fresh for every table.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#4A504D] max-w-[46ch]">
              From classic Mixed, Mango, Spicy Lime, and Stuffed Red Chilli to Sweet Mango Chutney,
              BOGO twin packs, and 4.5 kg Chaska &amp; Rozana jars—direct from our ISO 22000:2018 plant.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onShopNow}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-lg bg-[#007A6E] text-white text-sm font-semibold hover:bg-[#00635A] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007A6E]"
              >
                <span>Shop All 22 Pickles</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onExploreCustomBox}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 min-h-[48px] rounded-lg text-sm font-semibold text-[#171918] hover:text-[#007A6E] underline underline-offset-4 decoration-[#171918]/25 hover:decoration-[#007A6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                B2B / Wholesale Rates
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#171918]/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5C6360]">
              <span>ISO 22000:2018 Certified Co.</span>
              <span aria-hidden="true">·</span>
              <span>Cash on Delivery &amp; UPI available</span>
              <span aria-hidden="true">·</span>
              <span>Single Jars &amp; Full Cartons</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[460px] rounded-2xl overflow-hidden bg-[#EAE6DD] border border-[#171918]/8">
              {!imgError ? (
                <img
                  src={HERO_IMAGE}
                  alt="Assorted traditional Indian Nibbles pickles including Mixed Vegetable, Mango, Spicy Lime, and Green Chilli in glass jars surrounded by whole spices"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-center text-[#5C6360]">
                  <span className="font-display text-lg font-semibold text-[#171918]">
                    Nibbles Pickles — Pachranga Agro Foods
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#151B19]/75 via-[#151B19]/25 to-transparent p-5 sm:p-6 flex items-end justify-between gap-4 text-[#FAF9F6]">
                <p className="text-xs sm:text-sm font-medium">
                  Mixed, Mango, Lime &amp; Specialty Panipat Pickles — Freshly Sealed
                </p>
                <span className="font-mono text-xs text-[#FAF9F6]/85 whitespace-nowrap shrink-0 tabular-nums">
                  400g · 900g · 4.5 kg
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Proof Strip */}
        <div className="mt-10 sm:mt-12 pt-8 border-t border-[#171918]/10 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {PROOF_METRICS.map((metric) => (
            <div key={metric.label} className="min-w-0">
              {metric.value ? (
                <>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#171918] tabular-nums">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#171918]">{metric.label}</p>
                  <p className="mt-0.5 text-xs text-[#5C6360] leading-relaxed">{metric.sublabel}</p>
                </>
              ) : (
                <>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#171918] leading-tight">
                    {metric.label}
                  </p>
                  <p className="mt-1.5 text-xs text-[#5C6360] leading-relaxed">{metric.sublabel}</p>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
