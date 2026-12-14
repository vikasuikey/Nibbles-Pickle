import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { PICKLE_IMAGES, resolveProductImage, type Product } from '../data/products';

interface ProductArtworkProps {
  product: Product;
  className?: string;
}

export function BogoTwinVisual({
  product,
  className = '',
}: {
  product: Product;
  className?: string;
}) {
  const leftImg = product.image || resolveProductImage(PICKLE_IMAGES.mixed);
  const rightImg = resolveProductImage(
    product.id.includes('900g') ? PICKLE_IMAGES.chilli : PICKLE_IMAGES.mango
  );

  return (
    <div
      className={`relative w-full h-full bg-[#ECE8DF] overflow-hidden grid grid-cols-2 gap-[2px] ${className}`}
      role="img"
      aria-label={`${product.name} Buy 1 Get 1 twin jar photography`}
    >
      <div className="relative w-full h-full overflow-hidden">
        <img
          src={leftImg}
          alt={product.imageAlt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>
      <div className="relative w-full h-full overflow-hidden">
        <img
          src={rightImg}
          alt="Second jar in Nibbles BOGO twin value pack"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>
      {/* Center 1+1 BOGO Divider Tag */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="px-2.5 py-1 rounded-md bg-[#151B19]/90 text-[#FAF9F6] font-mono text-[11px] font-semibold tracking-wide shadow-md border border-white/15">
          1 + 1 BOGO
        </span>
      </div>
    </div>
  );
}

export function MonthlyBoxVisual({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative w-full h-full bg-[#ECE8DF] flex items-center justify-center overflow-hidden p-6 ${className}`}
      role="img"
      aria-label="Nibbles Pickles assorted family pack preview"
    >
      <div className="relative z-10 w-full max-w-[270px] aspect-[4/3] rounded-xl bg-[#006B60] shadow-[0_22px_36px_-14px_rgba(23,25,24,0.38)] border border-[#00574E] p-4 flex flex-col justify-between text-[#FAF9F6]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono tracking-[0.14em] text-[#B7E4DD]">NIBBLES PICKLE</p>
            <p className="font-display text-lg font-semibold leading-tight mt-0.5">
              Pachranga Family Pack
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#FAF9F6]/85 tabular-nums">Panipat</span>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-white/15 text-[11px] text-[#D8F1EC]">
          <span>ISO 22000:2018 Certified</span>
          <span className="font-mono tabular-nums">5% GST</span>
        </div>
      </div>
    </div>
  );
}

export function ProductArtwork({ product, className = '' }: ProductArtworkProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [product.image]);

  if (product.customVisual === 'bogo-twin') {
    return <BogoTwinVisual product={product} className={className} />;
  }

  if (product.customVisual === 'monthly-box') {
    return <MonthlyBoxVisual className={className} />;
  }

  if (!product.image || hasError) {
    return (
      <div
        className={`w-full h-full bg-[#ECE8DF] flex flex-col items-center justify-center p-6 text-center text-[#5C6360] ${className}`}
      >
        <Package className="w-8 h-8 mb-2 text-[#007A6E]" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-[#171918]">{product.shortName}</span>
        <span className="text-xs mt-1">{product.packSize ?? product.nutrition.servingSize}</span>
      </div>
    );
  }

  return (
    <img
      src={product.image}
      alt={product.imageAlt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover object-center ${className}`}
    />
  );
}
