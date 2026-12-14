import { Lock } from 'lucide-react';

interface FooterProps {
  onOpenOrderTracker: () => void;
  onOpenCustomBox: () => void;
  onOpenInstallGuide: () => void;
  onOpenAdmin: () => void;
}

export function Footer({
  onOpenOrderTracker,
  onOpenCustomBox,
  onOpenInstallGuide,
  onOpenAdmin,
}: FooterProps) {
  return (
    <footer id="contact" className="bg-[#FAF9F6] pt-14 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#171918]/10">
          <div className="md:col-span-5">
            <a
              href="#top"
              className="font-display text-xl font-bold tracking-tight text-[#171918] inline-flex items-center gap-2"
            >
              <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
                <rect x="2" y="2" width="24" height="24" rx="6" fill="#007A6E" />
                <rect x="9" y="6.5" width="10" height="2.6" rx="1.2" fill="#FAF9F6" />
                <path
                  d="M8.5 11.2c0-1 .8-1.7 1.8-1.7h7.4c1 0 1.8.7 1.8 1.7v8.2c0 1.4-1.1 2.4-2.5 2.4h-6c-1.4 0-2.5-1-2.5-2.4v-8.2z"
                  fill="#FAF9F6"
                />
                <circle cx="14" cy="15.5" r="2.3" fill="#007A6E" />
              </svg>
              Nibbles Pickles
            </a>
            <p className="mt-3 text-sm text-[#5C6360] max-w-[40ch] leading-relaxed">
              Pachranga Agro Foods Pvt. Ltd. — An ISO 22000:2018 Certified Co. Crafted in Panipat
              (132103), Haryana. CIN: U15134HR2021PTC093002.
            </p>
            <p className="mt-4 text-xs text-[#5C6360]">
              Email:{' '}
              <a href="mailto:info@nibbles.in" className="text-[#171918] hover:underline">
                info@nibbles.in
              </a>{' '}
              · M: <span className="font-mono text-[#171918]">9991777711</span> · www.nibbles.in
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-[#171918] mb-3.5">Shop Pickles</h3>
            <ul className="space-y-2.5 text-sm text-[#5C6360]">
              <li>
                <a href="#shop" className="hover:text-[#171918] transition-colors">
                  400g &amp; 500g Bottles
                </a>
              </li>
              <li>
                <a href="#shop" className="hover:text-[#171918] transition-colors">
                  900g PET Jars
                </a>
              </li>
              <li>
                <a href="#shop" className="hover:text-[#171918] transition-colors">
                  BOGO Twin Packs
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCustomBox}
                  className="hover:text-[#171918] transition-colors cursor-pointer text-left"
                >
                  B2B / Wholesale Rates
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-[#171918] mb-3.5">Company</h3>
            <ul className="space-y-2.5 text-sm text-[#5C6360]">
              <li>
                <a href="#story" className="hover:text-[#171918] transition-colors">
                  Our Panipat Craft
                </a>
              </li>
              <li>
                <a href="#macros" className="hover:text-[#171918] transition-colors">
                  22-Item Price List
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-[#171918] transition-colors">
                  Customer Reviews
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenInstallGuide}
                  className="hover:text-[#171918] transition-colors cursor-pointer text-left text-[#007A6E] font-medium"
                >
                  Install Mobile App
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-[#171918] mb-3.5">Orders &amp; Delivery</h3>
            <ul className="space-y-2.5 text-sm text-[#5C6360]">
              <li>
                <button
                  type="button"
                  onClick={onOpenOrderTracker}
                  className="hover:text-[#171918] transition-colors cursor-pointer text-left"
                >
                  Track Your Order
                </button>
              </li>
              <li>Free pan-India shipping above ₹999</li>
              <li>Cash on Delivery &amp; UPI accepted</li>
              <li>ISO 22000:2018 · 5% GST Inclusive</li>
            </ul>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C6360]">
          <p>© {new Date().getFullYear()} Pachranga Agro Foods Pvt. Ltd. (Nibbles Pickles), Panipat, Haryana.</p>
          <div className="flex flex-wrap items-center gap-4">
            <p>Secure payments via UPI · Cards · Razorpay · Cash on Delivery</p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#171918]/12 text-[#5C6360] hover:text-[#171918] hover:border-[#171918]/30 transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
