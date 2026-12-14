import { ArrowUpRight } from 'lucide-react';
import { CRAFT_PILLARS, formatINR, type Product } from '../data/products';

interface CraftAndMacrosSectionProps {
  barProducts: Product[];
  onSelectProduct: (product: Product) => void;
}

export function CraftAndMacrosSection({
  barProducts,
  onSelectProduct,
}: CraftAndMacrosSectionProps) {
  return (
    <section id="story" className="bg-[#151B19] text-[#FAF9F6] py-16 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Editorial Story Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pb-16 border-b border-white/12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-[#7FE0D4] mb-3">
              Pachranga Agro Foods Pvt. Ltd. · Panipat
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.08] text-balance">
              Traditional Panipat achar, crafted under ISO 22000:2018 standards.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#FAF9F6]/75 max-w-[44ch]">
              From Panipat (132103), Haryana—India’s historic home of pachranga pickles—Nibbles
              brings crisp seasonal produce, freshly roasted whole spices, and hygienic food-grade
              PET packaging straight to homes, kitchens, and distributors nationwide.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
            {CRAFT_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="pt-5 border-t border-white/15 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs text-[#7FE0D4] tabular-nums">
                    {pillar.index}.
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#FAF9F6]/72">
                    {pillar.description}
                  </p>
                </div>
                <p className="mt-4 font-mono text-xs text-[#B7E4DD]">{pillar.proof}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Complete 22-Item Customer Price List */}
        <div id="macros" className="pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#7FE0D4] mb-2">
                Effective 27/06/2026 · 5% GST Inclusive
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Complete Nibbles Pickle Price List ({barProducts.length} Items)
              </h3>
            </div>
            <p className="text-xs text-[#FAF9F6]/65">
              Select any item to view flavors, carton pricing &amp; ingredients
            </p>
          </div>

          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[740px] text-left border-collapse">
              <thead>
                <tr className="border-b border-white/15 text-xs text-[#FAF9F6]/65 font-medium">
                  <th className="py-3.5 pr-3 font-medium">S.No.</th>
                  <th className="py-3.5 px-3 font-medium">Pickle Variety</th>
                  <th className="py-3.5 px-3 font-medium">Size &amp; Packing</th>
                  <th className="py-3.5 px-3 font-medium text-right">Pcs / Ctn</th>
                  <th className="py-3.5 px-3 font-medium">Taste Profile</th>
                  <th className="py-3.5 px-3 font-medium text-right">MRP / Pc</th>
                  <th className="py-3.5 pl-3 font-medium text-right">Direct Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {barProducts.map((item, idx) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectProduct(item)}
                    className="group hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pr-3 font-mono text-xs text-[#FAF9F6]/65 tabular-nums whitespace-nowrap">
                      {item.sno ?? String(idx + 1)}
                    </td>
                    <td className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProduct(item);
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-white group-hover:text-[#7FE0D4] transition-colors text-left cursor-pointer"
                      >
                        <span>{item.shortName}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                      <p className="text-xs text-[#FAF9F6]/60 mt-0.5">{item.categoryLabel}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#FAF9F6]/80 whitespace-nowrap">
                      {item.packSize ?? item.nutrition.servingSize} · {item.packingType ?? 'PET Jar'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-[#FAF9F6]/85 tabular-nums whitespace-nowrap">
                      {item.pcsPerCarton ?? '12'}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#FAF9F6]/75 whitespace-nowrap">
                      {item.spiceLevel ?? 'Tangy & Spicy'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-[#FAF9F6]/60 line-through tabular-nums whitespace-nowrap">
                      {formatINR(item.originalPrice)}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-mono font-semibold text-[#7FE0D4] tabular-nums whitespace-nowrap">
                      {formatINR(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
