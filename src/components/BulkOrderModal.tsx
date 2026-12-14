import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  B2B_DISTRIBUTOR_THRESHOLD,
  B2B_MIN_ORDER_VALUE,
  B2B_SS_THRESHOLD,
  buildBulkCartItem,
  computeBulkPricingForTier,
  formatINRPrecise,
  generateCustomerOrderQtyCsvTemplate,
  getTierBillingColumnLabel,
  getTierLabel,
  parseCustomerOrderQtyFile,
  resolveAutoB2BTier,
  type BulkParseResult,
  type CustomerQtyUploadMatchResult,
} from '../lib/bulkOrderParser';
import type { BulkPricingTier, CartItem } from '../types/cart';

interface BulkOrderModalProps {
  isOpen: boolean;
  masterSheet: BulkParseResult | null;
  masterLoading: boolean;
  onClose: () => void;
  onAddBulkItemsToCart: (items: CartItem[]) => void;
}

const VOLUME_SLABS: { tier: BulkPricingTier; label: string; thresholdLabel: string }[] = [
  { tier: 'retailer', label: 'Retailer Rate', thresholdLabel: '₹20,000+' },
  { tier: 'distributor', label: 'Distributor Rate', thresholdLabel: '₹30,000+' },
  { tier: 'super-stockist', label: 'SS Rate', thresholdLabel: '₹50,000+' },
];

export function BulkOrderModal({
  isOpen,
  masterSheet,
  masterLoading,
  onClose,
  onAddBulkItemsToCart,
}: BulkOrderModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  const [uploadingQtyFile, setUploadingQtyFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSummary, setUploadSummary] = useState<CustomerQtyUploadMatchResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const items = masterSheet?.items ?? [];
  const categories = masterSheet?.categories ?? [];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (showSelectedOnly && !selectedIds[item.id]) return false;
      if (!q) return true;
      return (
        item.particulars.toLowerCase().includes(q) ||
        item.size.toLowerCase().includes(q) ||
        item.packingType.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.sno.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, categoryFilter, showSelectedOnly, selectedIds]);

  const allVisibleSelected =
    filteredItems.length > 0 && filteredItems.every((item) => Boolean(selectedIds[item.id]));

  // Automatically resolve the active B2B rate tier from checked items & quantities
  const tierResolution = useMemo(() => {
    const entries = items
      .filter((item) => selectedIds[item.id] && (quantities[item.id] ?? 0) > 0)
      .map((item) => ({ item, quantity: quantities[item.id] ?? 0 }));
    return resolveAutoB2BTier(entries);
  }, [items, selectedIds, quantities]);

  const activeTier = tierResolution.tier;

  const orderSummary = useMemo(() => {
    let selectedSkuCount = 0;
    let totalCartons = 0;
    let totalPieces = 0;
    let taxableTotal = 0;
    let gstTotal = 0;
    let grandTotal = 0;
    let totalMrpValue = 0;
    const gstByRate = new Map<number, number>();

    for (const item of items) {
      if (!selectedIds[item.id]) continue;
      const qty = quantities[item.id] ?? 0;
      if (qty <= 0) continue;

      const pricing = computeBulkPricingForTier(item, activeTier);
      selectedSkuCount += 1;
      totalCartons += qty;
      totalPieces += qty * item.pcsPerCarton;
      taxableTotal += pricing.billingPricePerCtn * qty;
      const lineGst = pricing.gstAmountPerCtn * qty;
      gstTotal += lineGst;
      gstByRate.set(pricing.gstRate, (gstByRate.get(pricing.gstRate) ?? 0) + lineGst);
      grandTotal += pricing.retailPerCtn * qty;
      totalMrpValue += pricing.mrpPerPc * item.pcsPerCarton * qty;
    }

    return {
      selectedSkuCount,
      totalCartons,
      totalPieces,
      taxableTotal,
      gstTotal,
      grandTotal,
      totalMrpValue,
      marginTotal: Math.max(0, totalMrpValue - grandTotal),
      gstByRate,
    };
  }, [items, selectedIds, quantities, activeTier]);

  if (!isOpen) return null;

  const toggleItemCheckbox = (itemId: string) => {
    const currentlyChecked = Boolean(selectedIds[itemId]);
    if (currentlyChecked) {
      setSelectedIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      setQuantities((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    } else {
      setSelectedIds((prev) => ({ ...prev, [itemId]: true }));
      setQuantities((prev) => ({
        ...prev,
        [itemId]: prev[itemId] && prev[itemId] > 0 ? prev[itemId] : 1,
      }));
    }
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = { ...prev };
        for (const item of filteredItems) delete next[item.id];
        return next;
      });
      setQuantities((prev) => {
        const next = { ...prev };
        for (const item of filteredItems) delete next[item.id];
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = { ...prev };
        for (const item of filteredItems) next[item.id] = true;
        return next;
      });
      setQuantities((prev) => {
        const next = { ...prev };
        for (const item of filteredItems) {
          if (!next[item.id] || next[item.id] <= 0) {
            next[item.id] = 1;
          }
        }
        return next;
      });
    }
  };

  const setItemQty = (itemId: string, nextQty: number) => {
    const clean = Number.isFinite(nextQty) ? Math.max(0, Math.min(500, Math.round(nextQty))) : 0;
    if (clean === 0) {
      setQuantities((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      setSelectedIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    } else {
      setQuantities((prev) => ({ ...prev, [itemId]: clean }));
      setSelectedIds((prev) => ({ ...prev, [itemId]: true }));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds({});
    setQuantities({});
    setUploadSummary(null);
    setUploadError(null);
  };

  const handleDownloadCustomerTemplate = () => {
    if (items.length === 0) return;
    const csv = generateCustomerOrderQtyCsvTemplate(items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'b2b_bulk_order_item_qty_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadCustomerQtyFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || items.length === 0) return;

    setUploadingQtyFile(true);
    setUploadError(null);
    setUploadSummary(null);

    try {
      const result = await parseCustomerOrderQtyFile(file, items);
      if (result.matchedCount === 0) {
        setUploadError(
          'No items with Order Qty > 0 matched the catalog. Download the Item & Qty CSV template, enter carton quantities, and upload again.'
        );
        return;
      }

      const nextSelected: Record<string, boolean> = {};
      for (const id of Object.keys(result.matchedQuantities)) {
        nextSelected[id] = true;
      }
      setSelectedIds(nextSelected);
      setQuantities(result.matchedQuantities);
      setUploadSummary(result);
      setShowSelectedOnly(true);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not read that CSV/Excel file. Please try again.'
      );
    } finally {
      setUploadingQtyFile(false);
    }
  };

  const handleAddSelectedToCart = () => {
    if (items.length === 0) return;
    const cartItems: CartItem[] = [];
    for (const item of items) {
      if (!selectedIds[item.id]) continue;
      const qty = quantities[item.id] ?? 0;
      if (qty <= 0) continue;
      cartItems.push(buildBulkCartItem(item, qty, activeTier, uploadSummary?.fileName));
    }
    if (cartItems.length === 0) return;
    onAddBulkItemsToCart(cartItems);
  };

  // Progress bar metrics for current slab / next slab
  const targetThreshold = !tierResolution.meetsMinOrder
    ? B2B_MIN_ORDER_VALUE
    : tierResolution.nextTierThreshold ?? B2B_SS_THRESHOLD;
  const currentProgressAmount = !tierResolution.meetsMinOrder
    ? tierResolution.activeTotal
    : tierResolution.nextTier === 'distributor'
      ? tierResolution.distTotal
      : tierResolution.nextTier === 'super-stockist'
        ? tierResolution.ssTotal
        : B2B_SS_THRESHOLD;
  const progressPct = Math.min(100, Math.round((currentProgressAmount / targetThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-5 bg-[#151B19]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-order-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] bg-[#FAF9F6] rounded-2xl border border-[#171918]/12 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={(e) => {
            void handleUploadCustomerQtyFile(e);
          }}
          className="hidden"
        />

        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#171918]/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#007A6E]/10 text-[#007A6E] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="bulk-order-title"
                className="font-display text-base sm:text-lg font-bold text-[#171918] truncate"
              >
                B2B Bulk Order · Auto Volume Pricing
              </h2>
              <p className="text-xs text-[#5C6360] truncate">
                Check items or upload an Item &amp; Qty CSV/Excel — rate auto-switches at ₹20K
                (Retailer), ₹30K (Distributor), and ₹50K (SS)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk order modal"
            className="p-2 rounded-lg text-[#5C6360] hover:text-[#171918] hover:bg-[#171918]/5 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Automatic Volume Slab Strip (Read-Only Indicator — Auto-Switches by Order Value) */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#EFECE5] border-b border-[#171918]/10 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-3 gap-2 flex-1 max-w-2xl">
              {VOLUME_SLABS.map((slab) => {
                const isActive =
                  (slab.tier === 'retailer' && activeTier === 'retailer' && tierResolution.meetsMinOrder) ||
                  (slab.tier === 'distributor' && activeTier === 'distributor') ||
                  (slab.tier === 'super-stockist' && activeTier === 'super-stockist');
                const isPreviewDefault =
                  slab.tier === 'retailer' && !tierResolution.meetsMinOrder;

                return (
                  <div
                    key={slab.tier}
                    className={`px-3 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-1.5 transition-all ${
                      isActive
                        ? 'bg-[#007A6E] text-white border-[#007A6E] shadow-xs'
                        : isPreviewDefault
                          ? 'bg-white text-[#171918] border-[#007A6E]/35'
                          : 'bg-white/70 text-[#5C6360] border-[#171918]/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate leading-tight">{slab.label}</p>
                      <p
                        className={`font-mono text-[10px] ${
                          isActive ? 'text-white/85' : 'text-[#787F7C]'
                        }`}
                      >
                        {slab.thresholdLabel}
                      </p>
                    </div>
                    {isActive && (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-white" aria-hidden="true" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00635A] whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#007A6E]" aria-hidden="true" />
              <span>
                Active Rate: <strong>{getTierLabel(activeTier)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Top Toolbar: CSV Item+Qty Upload, Template Download, Search & Filters */}
        <div className="px-5 sm:px-6 py-3 bg-white border-b border-[#171918]/10 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingQtyFile || masterLoading || items.length === 0}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007A6E] text-white text-xs font-semibold hover:bg-[#00635A] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {uploadingQtyFile ? 'Calculating...' : 'Upload Item & Qty Sheet (CSV/Excel)'}
                </span>
              </button>

              <button
                type="button"
                disabled={masterLoading || items.length === 0}
                onClick={handleDownloadCustomerTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#007A6E]/35 bg-[#007A6E]/[0.05] text-xs font-semibold text-[#007A6E] hover:bg-[#007A6E]/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Item &amp; Qty CSV Template</span>
              </button>
            </div>

            <div className="text-[11px] text-[#5C6360]">
              {items.length} SKUs · Prices, GST &amp; MRP auto-calculated by order value
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-2 md:items-center justify-between">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search
                  className="w-3.5 h-3.5 text-[#787F7C] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search SKU, size, packing, or S.No..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                />
              </div>

              {categories.length > 1 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by product category"
                  className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                >
                  <option value="all">All Categories ({items.length})</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} ({items.filter((i) => i.category === cat).length})
                    </option>
                  ))}
                </select>
              )}

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#171918]/15 bg-[#FAF9F6] text-xs font-medium text-[#171918] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSelectedOnly}
                  onChange={(e) => setShowSelectedOnly(e.target.checked)}
                  className="accent-[#007A6E]"
                />
                <span>Checked Only ({orderSummary.selectedSkuCount})</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="px-2.5 py-1.5 rounded-lg border border-[#007A6E]/30 text-[11px] font-semibold text-[#007A6E] hover:bg-[#007A6E]/8 cursor-pointer"
              >
                {allVisibleSelected ? 'Uncheck Visible' : 'Check All Visible'}
              </button>
              {orderSummary.selectedSkuCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-2.5 py-1.5 rounded-lg border border-[#171918]/15 text-[11px] font-medium text-[#5C6360] hover:text-[#B91C1C] cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
            </div>
          </div>
        </div>

        {uploadError && (
          <div className="mx-5 sm:mx-6 mt-3 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] shrink-0">
            {uploadError}
          </div>
        )}

        {uploadSummary && (
          <div className="mx-5 sm:mx-6 mt-3 p-3 rounded-xl bg-[#007A6E]/[0.07] border border-[#007A6E]/25 text-xs text-[#00635A] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <strong>{uploadSummary.fileName}:</strong> Matched{' '}
              <strong>{uploadSummary.matchedCount} items</strong> — automatically applied{' '}
              <strong>{getTierLabel(activeTier)}</strong> rate based on your order value.
              {uploadSummary.unmatchedRows.length > 0 && (
                <span className="block text-[11px] text-[#92400E] mt-0.5">
                  Unmatched rows ({uploadSummary.unmatchedRows.length}):{' '}
                  {uploadSummary.unmatchedRows.slice(0, 4).join(', ')}
                  {uploadSummary.unmatchedRows.length > 4 ? '…' : ''}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowSelectedOnly(false)}
              className="text-[11px] font-semibold underline cursor-pointer"
            >
              Show All SKUs
            </button>
          </div>
        )}

        {/* Main Auto-Tier Bulk Order Table */}
        <div className="flex-1 overflow-auto px-4 sm:px-6 py-3">
          {masterLoading ? (
            <div className="py-16 text-center bg-white rounded-xl border border-[#171918]/10 text-xs text-[#5C6360]">
              Loading B2B wholesale catalog...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-[#171918]/10">
              <Package className="w-8 h-8 mx-auto text-[#9CA3AF] mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#171918]">No matching items</p>
              <p className="text-xs text-[#5C6360] mt-1">
                Clear your filter or uncheck "Checked Only" to see all {items.length} products.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-xl border border-[#171918]/10">
              <table className="w-full text-left border-collapse text-xs min-w-[1060px]">
                <thead className="sticky top-0 z-10 bg-[#FAF9F6] border-b border-[#171918]/12 text-[10px] uppercase tracking-[0.05em] text-[#5C6360]">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all visible items"
                        className="w-4 h-4 accent-[#007A6E] cursor-pointer align-middle"
                      />
                    </th>
                    <th className="py-2.5 px-2 font-semibold w-10">S.No</th>
                    <th className="py-2.5 px-3 font-semibold min-w-[180px]">Particulars</th>
                    <th className="py-2.5 px-2 font-semibold whitespace-nowrap">Size</th>
                    <th className="py-2.5 px-2 font-semibold whitespace-nowrap">Type of Packing</th>
                    <th className="py-2.5 px-2 font-semibold text-center whitespace-nowrap">
                      Pcs. in Carton
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                      {getTierBillingColumnLabel(activeTier)}
                      <span className="block text-[9px] font-normal normal-case text-[#787F7C]">
                        Excl. GST / Ctn
                      </span>
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                      GST @
                      <span className="block text-[9px] font-normal normal-case text-[#787F7C]">
                        Rate &amp; Amt/Ctn
                      </span>
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                      {activeTier === 'retailer' ? 'Retail' : 'Landing'}
                      <span className="block text-[9px] font-normal normal-case text-[#787F7C]">
                        Per Ctn. (Incl. GST)
                      </span>
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                      {activeTier === 'retailer' ? 'Retail' : 'Rate'}
                      <span className="block text-[9px] font-normal normal-case text-[#787F7C]">
                        Per Pc.
                      </span>
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                      MRP
                      <span className="block text-[9px] font-normal normal-case text-[#787F7C]">
                        Per Pc.
                      </span>
                    </th>
                    <th className="py-2.5 px-2.5 font-semibold text-center w-32">Qty (Ctns)</th>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                      Line Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171918]/8">
                  {filteredItems.map((item) => {
                    const isChecked = Boolean(selectedIds[item.id]);
                    const qty = quantities[item.id] ?? 0;
                    const pricing = computeBulkPricingForTier(item, activeTier);
                    const lineTotal = isChecked ? pricing.retailPerCtn * qty : 0;
                    const marginPct =
                      pricing.mrpPerPc > 0
                        ? Math.round(
                            ((pricing.mrpPerPc - pricing.retailPerPc) / pricing.mrpPerPc) * 100
                          )
                        : 0;

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isChecked
                            ? 'bg-[#007A6E]/[0.05] hover:bg-[#007A6E]/[0.08]'
                            : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleItemCheckbox(item.id)}
                            aria-label={`Select ${item.particulars}`}
                            className="w-4 h-4 accent-[#007A6E] cursor-pointer align-middle"
                          />
                        </td>

                        <td className="py-2.5 px-2 font-mono text-[#5C6360] tabular-nums">
                          {item.sno}
                        </td>

                        <td
                          onClick={() => toggleItemCheckbox(item.id)}
                          className="py-2.5 px-3 cursor-pointer"
                        >
                          <p className="font-semibold text-[#171918] leading-snug">
                            {item.particulars}
                          </p>
                          <span className="inline-block mt-0.5 px-1.5 rounded bg-[#EFECE5] text-[#4A504D] font-medium text-[10px]">
                            {item.category}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 text-[#171918] whitespace-nowrap font-medium">
                          {item.size || '—'}
                        </td>

                        <td className="py-2.5 px-2 text-[#4A504D] whitespace-nowrap">
                          {item.packingType || '—'}
                        </td>

                        <td className="py-2.5 px-2 text-center font-mono font-medium text-[#171918] tabular-nums whitespace-nowrap">
                          {item.pcsLabel}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono font-medium tabular-nums text-[#171918] whitespace-nowrap">
                          {formatINRPrecise(pricing.billingPricePerCtn)}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="inline-block px-1 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] text-[10px] font-semibold mr-1">
                            {pricing.gstRate}%
                          </span>
                          <span className="text-[#4A504D]">
                            {formatINRPrecise(pricing.gstAmountPerCtn)}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-[#007A6E] whitespace-nowrap">
                          {formatINRPrecise(pricing.retailPerCtn)}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-[#171918] whitespace-nowrap">
                          {formatINRPrecise(pricing.retailPerPc)}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-[#171918]">
                            {formatINRPrecise(pricing.mrpPerPc)}
                          </span>
                          {marginPct > 0 && (
                            <span className="block text-[10px] text-[#007A6E] font-sans font-medium">
                              {marginPct}% off MRP
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5">
                          <div className="inline-flex items-center border border-[#171918]/18 rounded-lg bg-white">
                            <button
                              type="button"
                              onClick={() => setItemQty(item.id, qty - 1)}
                              aria-label={`Decrease cartons for ${item.particulars}`}
                              className="w-7 h-7 flex items-center justify-center text-[#171918] hover:bg-[#171918]/5 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={500}
                              value={qty === 0 ? '' : qty}
                              placeholder="0"
                              aria-label={`Carton quantity for ${item.particulars}`}
                              onChange={(e) => setItemQty(item.id, Number(e.target.value))}
                              className="w-11 h-7 text-center font-mono text-xs font-semibold text-[#171918] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() => setItemQty(item.id, qty + 1)}
                              aria-label={`Increase cartons for ${item.particulars}`}
                              className="w-7 h-7 flex items-center justify-center text-[#171918] hover:bg-[#171918]/5 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {isChecked && qty > 0 ? (
                            <div>
                              <span className="font-bold text-[#171918]">
                                {formatINRPrecise(lineTotal)}
                              </span>
                              <span className="block text-[10px] text-[#5C6360]">
                                {(qty * item.pcsPerCarton).toLocaleString('en-IN')} pcs
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#9CA3AF]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sticky Footer: Auto-Slab Progress + Totals + Add to Cart CTA */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-[#171918]/12 shrink-0 space-y-2.5">
          <div
            className={`px-3 py-2 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              tierResolution.meetsMinOrder
                ? 'bg-[#007A6E]/[0.07] border-[#007A6E]/25 text-[#00635A]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            <span className="font-medium">
              {!tierResolution.meetsMinOrder ? (
                <>
                  Min B2B order is <strong>{formatINRPrecise(B2B_MIN_ORDER_VALUE)}</strong> (Retailer
                  Rate) · Add{' '}
                  <strong className="font-mono">
                    {formatINRPrecise(tierResolution.minOrderShortfall)}
                  </strong>{' '}
                  more to place order.
                </>
              ) : tierResolution.nextTier === 'distributor' ? (
                <>
                  <strong>Retailer Rate</strong> active · Add{' '}
                  <strong className="font-mono">
                    {formatINRPrecise(tierResolution.amountToNextTier)}
                  </strong>{' '}
                  more to auto-upgrade to{' '}
                  <strong>
                    Distributor Rate ({formatINRPrecise(B2B_DISTRIBUTOR_THRESHOLD)}+)
                  </strong>
                  .
                </>
              ) : tierResolution.nextTier === 'super-stockist' ? (
                <>
                  <strong>Distributor Rate</strong> active · Add{' '}
                  <strong className="font-mono">
                    {formatINRPrecise(tierResolution.amountToNextTier)}
                  </strong>{' '}
                  more to auto-upgrade to{' '}
                  <strong>
                    Super Stockist (SS) Rate ({formatINRPrecise(B2B_SS_THRESHOLD)}+)
                  </strong>
                  .
                </>
              ) : (
                <>
                  <strong>Super Stockist (SS) Rate</strong> unlocked ({formatINRPrecise(B2B_SS_THRESHOLD)}
                  +) — lowest wholesale pricing automatically applied!
                </>
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-28 h-1.5 rounded-full bg-black/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    tierResolution.meetsMinOrder ? 'bg-[#007A6E]' : 'bg-[#D97706]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold tabular-nums">
                {progressPct}%
              </span>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs flex-1">
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[#5C6360]">
                  Active: {getTierLabel(activeTier)}
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#171918] tabular-nums">
                  {orderSummary.selectedSkuCount} SKUs · {orderSummary.totalCartons} Ctns
                </p>
                <p className="text-[10px] text-[#5C6360] font-mono">
                  {orderSummary.totalPieces.toLocaleString('en-IN')} pcs total
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[#5C6360]">
                  Billing (Excl. Tax)
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#171918] tabular-nums">
                  {formatINRPrecise(orderSummary.taxableTotal)}
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[#5C6360]">
                  Total GST Tax
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#92400E] tabular-nums">
                  {formatINRPrecise(orderSummary.gstTotal)}
                </p>
                {orderSummary.gstByRate.size > 0 && (
                  <p className="text-[10px] text-[#5C6360] font-mono">
                    {Array.from(orderSummary.gstByRate.entries())
                      .sort((a, b) => a[0] - b[0])
                      .map(([rate, amt]) => `${rate}%: ${formatINRPrecise(amt)}`)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[#5C6360]">
                  Total MRP Value
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#171918] tabular-nums">
                  {formatINRPrecise(orderSummary.totalMrpValue)}
                </p>
                {orderSummary.marginTotal > 0 && (
                  <p className="text-[10px] text-[#007A6E] font-medium">
                    Margin {formatINRPrecise(orderSummary.marginTotal)}
                  </p>
                )}
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[#5C6360]">
                  Order Total (Incl. Tax)
                </p>
                <p className="mt-0.5 font-mono text-base font-bold text-[#007A6E] tabular-nums">
                  {formatINRPrecise(orderSummary.grandTotal)}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={orderSummary.selectedSkuCount === 0}
              onClick={handleAddSelectedToCart}
              className="inline-flex items-center justify-center gap-2 px-5 h-12 rounded-xl bg-[#007A6E] text-white text-sm font-semibold hover:bg-[#00635A] disabled:bg-[#9CA3AF] active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {orderSummary.selectedSkuCount === 0
                  ? 'Check Items to Add to Cart'
                  : `Add ${orderSummary.selectedSkuCount} Items (${orderSummary.totalCartons} Ctns) to Cart`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
