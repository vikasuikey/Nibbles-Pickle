import * as XLSX from 'xlsx';
import type { BulkItemPricing, BulkPriceListItem, BulkPricingTier, CartItem } from '../types/cart';

export const SAMPLE_PRICE_LIST_URL =
  '/assets/aistudio/Nibbles_SS_Price_List_Pan_India_june2026_58c24442.pdf';
export const SAMPLE_PRICE_LIST_NAME = 'Nibbles_SS_Price_List_Pan_India_june2026.pdf';
export const B2B_MIN_ORDER_VALUE = 20000;
export const B2B_DISTRIBUTOR_THRESHOLD = 30000;
export const B2B_SS_THRESHOLD = 50000;

export interface BulkParseResult {
  fileName: string;
  documentTitle?: string;
  effectiveDate?: string;
  items: BulkPriceListItem[];
  categories: string[];
  hasMultiTierPricing: boolean;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function parseNumber(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const cleaned = String(raw ?? '')
    .replace(/[₹,\s%]/g, '')
    .trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Parses piece count strings such as "24", "1440", "24+24" (BOGO = 24 paid sets / 48 units), "12+12".
 * For BOGO packs like "24+24" where retail per pc is per BOGO bundle (e.g. 3000 / 24 = 125),
 * we keep the paid unit count (first number) as pcsPerCarton so retailPerCtn / pcsPerCarton == retailPerPc.
 */
function parsePcsCount(raw: string): { pcsPerCarton: number; pcsLabel: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const bogoMatch = trimmed.match(/^(\d+)\s*\+\s*(\d+)$/);
  if (bogoMatch) {
    const paid = Number(bogoMatch[1]);
    if (paid > 0) {
      return { pcsPerCarton: paid, pcsLabel: `${bogoMatch[1]}+${bogoMatch[2]}` };
    }
  }
  const simpleMatch = trimmed.match(/^(\d+)$/);
  if (simpleMatch) {
    const val = Number(simpleMatch[1]);
    if (val > 0) {
      return { pcsPerCarton: val, pcsLabel: String(val) };
    }
  }
  return null;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function formatCategoryLabel(raw: string): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  // Collapse spaced-out banner letters like "N I B B L E S S A U C E S"
  const unspaced = collapsed.replace(/\b([A-Z])\s+(?=[A-Z]\b)/g, '$1');
  if (/pickle/i.test(unspaced)) return 'Pickles';
  if (/murabba/i.test(unspaced)) return 'Murabba';
  if (/sauce|ketchup/i.test(unspaced)) return 'Sauces & Ketchup';
  if (/vinegar/i.test(unspaced)) return 'Vinegar';
  return unspaced
    .replace(/^nibbles\s*/i, '')
    .replace(/[()]/g, '')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Bulk Wholesale';
}

export function formatINRPrecise(amount: number): string {
  const hasPaise = Math.abs(amount - Math.round(amount)) > 0.004;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function computeBulkPricingForTier(
  item: BulkPriceListItem,
  tier: BulkPricingTier
): {
  billingPricePerCtn: number;
  gstRate: number;
  gstAmountPerCtn: number;
  retailPerCtn: number;
  retailPerPc: number;
  mrpPerPc: number;
} {
  let billingPricePerCtn = item.billingDistToRet;
  if (tier === 'super-stockist' && typeof item.billingCoToSS === 'number' && item.billingCoToSS > 0) {
    billingPricePerCtn = item.billingCoToSS;
  } else if (
    tier === 'distributor' &&
    typeof item.billingSSToDist === 'number' &&
    item.billingSSToDist > 0
  ) {
    billingPricePerCtn = item.billingSSToDist;
  }

  const gstRate = item.gstRate;
  const gstAmountPerCtn =
    tier === 'retailer' && item.gstAmountPerCtn > 0
      ? round2(item.gstAmountPerCtn)
      : round2((billingPricePerCtn * gstRate) / 100);

  const landingPerCtn =
    tier === 'retailer' && item.retailPerCtn > 0
      ? round2(item.retailPerCtn)
      : round2(billingPricePerCtn + gstAmountPerCtn);

  const retailPerPc =
    tier === 'retailer' && item.retailPerPc > 0
      ? round2(item.retailPerPc)
      : round2(landingPerCtn / Math.max(1, item.pcsPerCarton));

  return {
    billingPricePerCtn: round2(billingPricePerCtn),
    gstRate,
    gstAmountPerCtn,
    retailPerCtn: landingPerCtn,
    retailPerPc,
    mrpPerPc: round2(item.mrpPerPc),
  };
}

export function getTierLabel(tier: BulkPricingTier): string {
  if (tier === 'super-stockist') return 'Super Stockist (SS)';
  if (tier === 'distributor') return 'Distributor';
  return 'Retailer';
}

export function getTierBillingColumnLabel(tier: BulkPricingTier): string {
  if (tier === 'super-stockist') return 'SS Billing Price';
  if (tier === 'distributor') return 'Distributor Billing';
  return 'Retailer Billing';
}

export interface AutoB2BTierResolution {
  tier: BulkPricingTier;
  ssTotal: number;
  distTotal: number;
  retailerTotal: number;
  activeTotal: number;
  nextTier: BulkPricingTier | null;
  nextTierThreshold: number | null;
  amountToNextTier: number;
  minOrderShortfall: number;
  meetsMinOrder: boolean;
}

/**
 * Automatically selects the B2B rate tier from order value without boundary oscillation:
 * - ₹50,000+ (at SS rate) → Super Stockist (SS) Rate
 * - ₹30,000+ (at Distributor rate) → Distributor Rate
 * - ₹20,000+ (minimum B2B order) → Retailer Rate
 */
export function resolveAutoB2BTier(
  entries: { item: BulkPriceListItem; quantity: number }[]
): AutoB2BTierResolution {
  let ssTotal = 0;
  let distTotal = 0;
  let retailerTotal = 0;

  for (const { item, quantity } of entries) {
    if (quantity <= 0) continue;
    ssTotal += computeBulkPricingForTier(item, 'super-stockist').retailPerCtn * quantity;
    distTotal += computeBulkPricingForTier(item, 'distributor').retailPerCtn * quantity;
    retailerTotal += computeBulkPricingForTier(item, 'retailer').retailPerCtn * quantity;
  }

  ssTotal = round2(ssTotal);
  distTotal = round2(distTotal);
  retailerTotal = round2(retailerTotal);

  let tier: BulkPricingTier = 'retailer';
  let activeTotal = retailerTotal;
  let nextTier: BulkPricingTier | null = 'distributor';
  let nextTierThreshold: number | null = B2B_DISTRIBUTOR_THRESHOLD;
  let amountToNextTier = Math.max(0, round2(B2B_DISTRIBUTOR_THRESHOLD - distTotal));

  if (ssTotal >= B2B_SS_THRESHOLD) {
    tier = 'super-stockist';
    activeTotal = ssTotal;
    nextTier = null;
    nextTierThreshold = null;
    amountToNextTier = 0;
  } else if (distTotal >= B2B_DISTRIBUTOR_THRESHOLD) {
    tier = 'distributor';
    activeTotal = distTotal;
    nextTier = 'super-stockist';
    nextTierThreshold = B2B_SS_THRESHOLD;
    amountToNextTier = Math.max(0, round2(B2B_SS_THRESHOLD - ssTotal));
  }

  const minOrderShortfall = Math.max(0, round2(B2B_MIN_ORDER_VALUE - activeTotal));

  return {
    tier,
    ssTotal,
    distTotal,
    retailerTotal,
    activeTotal,
    nextTier,
    nextTierThreshold,
    amountToNextTier,
    minOrderShortfall,
    meetsMinOrder: activeTotal >= B2B_MIN_ORDER_VALUE,
  };
}

/**
 * Reprices all bulk items in the shopping cart whenever quantities change,
 * automatically switching between Retailer (₹20K+), Distributor (₹30K+), and SS (₹50K+) rates.
 */
export function repriceBulkCartItems(
  cartItems: CartItem[],
  masterItems: BulkPriceListItem[] | null | undefined
): CartItem[] {
  if (!masterItems || masterItems.length === 0) return cartItems;
  const masterById = new Map<string, BulkPriceListItem>();
  for (const item of masterItems) {
    masterById.set(item.id, item);
  }

  const matchedEntries: { cartIndex: number; item: BulkPriceListItem; quantity: number }[] = [];
  cartItems.forEach((ci, idx) => {
    if (!ci.bulkPricing) return;
    const rawId = ci.lineId.replace(/^bulk-/, '').replace(/::(retailer|distributor|super-stockist)$/, '');
    const master = masterById.get(rawId);
    if (master) {
      matchedEntries.push({ cartIndex: idx, item: master, quantity: ci.quantity });
    }
  });

  if (matchedEntries.length === 0) return cartItems;

  const { tier } = resolveAutoB2BTier(
    matchedEntries.map((e) => ({ item: e.item, quantity: e.quantity }))
  );

  const repriced = [...cartItems];
  for (const entry of matchedEntries) {
    const existing = cartItems[entry.cartIndex];
    repriced[entry.cartIndex] = buildBulkCartItem(
      entry.item,
      existing.quantity,
      tier,
      existing.bulkPricing?.sourceFileName
    );
  }
  return repriced;
}

export function buildBulkCartItem(
  item: BulkPriceListItem,
  quantity: number,
  tier: BulkPricingTier,
  sourceFileName?: string
): CartItem {
  const pricing = computeBulkPricingForTier(item, tier);
  const safeQty = Math.max(1, Math.min(500, Math.round(quantity)));
  const totalMrpPerCtn = round2(pricing.mrpPerPc * Math.max(1, item.pcsPerCarton));
  const packBits = [item.size, item.packingType, `${item.pcsLabel} pcs/ctn`]
    .filter(Boolean)
    .join(' · ');

  // Only persist the active volume tier's pricing (never expose other channel prices/margins)
  const bulkPricing: BulkItemPricing = {
    isBulk: true,
    sno: item.sno,
    category: item.category,
    size: item.size,
    packingType: item.packingType,
    pcsPerCarton: item.pcsPerCarton,
    pcsLabel: item.pcsLabel,
    pricingTier: tier,
    billingPricePerCtn: pricing.billingPricePerCtn,
    gstRate: pricing.gstRate,
    gstAmountPerCtn: pricing.gstAmountPerCtn,
    retailPerCtn: pricing.retailPerCtn,
    retailPerPc: pricing.retailPerPc,
    mrpPerPc: pricing.mrpPerPc,
    sourceFileName,
  };

  const summary = `${getTierLabel(tier)} · Base ${formatINRPrecise(pricing.billingPricePerCtn)} + GST ${pricing.gstRate}% (${formatINRPrecise(pricing.gstAmountPerCtn)}) · Rate ${formatINRPrecise(pricing.retailPerPc)}/pc · MRP ${formatINRPrecise(pricing.mrpPerPc)}/pc`;

  return {
    lineId: `bulk-${item.id}`,
    productId: `bulk-${slugify(item.particulars || item.id)}`,
    name: `${item.particulars}${item.size ? ` (${item.size})` : ''}`,
    shortName: item.particulars.slice(0, 80),
    packId: `ctn-${tier}`,
    packLabel: packBits || `${item.pcsLabel} pcs/ctn`,
    unitPrice: pricing.retailPerCtn,
    originalUnitPrice: Math.max(totalMrpPerCtn, pricing.retailPerCtn),
    quantity: safeQty,
    customMixSummary: summary.slice(0, 200),
    bulkPricing,
  };
}

/**
 * Parses a PDF price list / bulk order sheet completely client-side using pdfjs-dist.
 */
async function parsePdfBulkFile(buffer: ArrayBuffer, fileName: string): Promise<BulkParseResult> {
  const pdfjs = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdfDoc = await loadingTask.promise;

  let currentCategory = 'Bulk Catalog';
  let currentGstRate = 5;
  let documentTitle: string | undefined;
  let effectiveDate: string | undefined;
  const items: BulkPriceListItem[] = [];
  let hasMultiTierPricing = false;

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Group PDF text spans into horizontal rows by quantized Y coordinate
    const rowBuckets = new Map<number, { x: number; str: string }[]>();
    for (const rawItem of textContent.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const y = Math.round(rawItem.transform[5] / 4) * 4;
      const x = Math.round(rawItem.transform[4]);
      const bucket = rowBuckets.get(y) ?? [];
      bucket.push({ x, str: rawItem.str.trim() });
      rowBuckets.set(y, bucket);
    }

    const sortedRows = [...rowBuckets.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, cells]) => cells.sort((a, b) => a.x - b.x));

    for (const cells of sortedRows) {
      const joined = cells.map((c) => c.str).join(' ');
      const upper = joined.toUpperCase();

      if (pageNum === 1 && !documentTitle && /PVT\.?\s*LTD|PRICE LIST|CATALOG/i.test(joined)) {
        if (/PVT\.?\s*LTD/i.test(joined)) {
          documentTitle = joined.trim();
        }
      }
      if (!effectiveDate) {
        const effMatch = joined.match(/effective\s+from\s*[.:]?\s*([0-9./-]+)/i);
        if (effMatch) {
          effectiveDate = effMatch[1];
        }
      }

      // Detect category header rows (e.g., "NIBBLES PICKLE", "N I B B L E S ( M U R A B B A )", "NIBBLES VINEGAR")
      if (
        /N\s*I\s*B\s*B\s*L\s*E\s*S/i.test(joined) ||
        (/PACKING/i.test(upper) && /CARTON/i.test(upper))
      ) {
        const firstCell = cells[0]?.str ?? '';
        if (/PICKLE/i.test(joined)) currentCategory = 'Pickles';
        else if (/MURABBA/i.test(joined)) currentCategory = 'Murabba';
        else if (/VINEGAR/i.test(joined)) currentCategory = 'Vinegar';
        else if (/SAUCE/i.test(joined)) currentCategory = 'Sauces & Ketchup';
        else if (
          !/S\.?\s*NO/i.test(upper) &&
          cells.length <= 2 &&
          firstCell.length >= 4 &&
          !/TERMS|PAYMENT|COMPANY|VISIT|CIN|ISO/i.test(upper)
        ) {
          currentCategory = formatCategoryLabel(firstCell);
        }
      }

      // Detect GST rate in header sub-row (e.g., "5%", "12%", "18%", or standalone "18" next to PER CTN.)
      if (/PACKING|PER\s*CTN|CARTON|GST/i.test(upper)) {
        const pctMatch = joined.match(/(?:GST\s*@?\s*)?(5|12|18|28)\s*%/i);
        if (pctMatch) {
          currentGstRate = Number(pctMatch[1]);
        } else if (/PER\s*CTN/i.test(upper)) {
          const gstCell = cells.find(
            (c) => /^(5|12|18|28)%?$/.test(c.str) && c.x > 650 && c.x < 770
          );
          if (gstCell) {
            currentGstRate = Number(gstCell.str.replace('%', ''));
          }
        }
        continue;
      }

      // Skip header/footer/terms rows
      if (
        /S\.?\s*NO\.?|PARTICULARS|TERMS\s*&|NO REPLACEMENT|PAYMENT ONLY|COMPANY RESERVE|VISIT US|CIN NO|SS PRICE LIST/i.test(
          upper
        )
      ) {
        continue;
      }

      // Extract trailing numeric cells from the right side of the row
      const trailingNumbers: { index: number; value: number }[] = [];
      for (let i = cells.length - 1; i >= 0; i--) {
        const num = parseNumber(cells[i].str);
        if (num !== null) {
          trailingNumbers.unshift({ index: i, value: num });
        } else {
          break;
        }
      }

      // Full 13-column wholesale sheet format (9+ trailing numbers: CoToSS, SSMar, SSToDist, DistMar, DistToRet, GST, RetailCtn, RetailPc, MRP; optionally preceded by PcsInCtn)
      if (trailingNumbers.length >= 9) {
        const lastNine = trailingNumbers.slice(-9).map((t) => t.value);
        const [
          billingCoToSS,
          ssMargin,
          billingSSToDist,
          distMargin,
          billingDistToRet,
          gstAmountPerCtn,
          retailPerCtn,
          retailPerPc,
          mrpPerPc,
        ] = lastNine;

        const nineStartIdx = trailingNumbers[trailingNumbers.length - 9].index;
        const leftCells = cells.slice(0, nineStartIdx).map((c) => c.str);

        if (leftCells.length === 0) continue;

        // Last cell of leftCells should be pcsInCarton (e.g. "24", "1440", "24+24")
        let pcsParsed: { pcsPerCarton: number; pcsLabel: string } | null = null;
        if (leftCells.length >= 2) {
          pcsParsed = parsePcsCount(leftCells[leftCells.length - 1]);
          if (pcsParsed) leftCells.pop();
        }
        if (!pcsParsed) {
          const inferredPcs = retailPerPc > 0 ? Math.round(retailPerCtn / retailPerPc) : 1;
          pcsParsed = {
            pcsPerCarton: Math.max(1, inferredPcs),
            pcsLabel: String(Math.max(1, inferredPcs)),
          };
        }

        // Next from right is packing type (PET BOTTLE, PET JAR, GLASS BTL, etc.)
        const packingType = leftCells.length >= 2 ? leftCells.pop() ?? '' : '';
        // Next from right is size (400 GMS., 900 GMS, 1 KG., 4.5 KGS, 400G+400G, 180 ML)
        const size = leftCells.length >= 2 ? leftCells.pop() ?? '' : '';

        const nameCombined = leftCells.join(' ').trim();
        const snoMatch = nameCombined.match(/^(\d{1,3})\s+(.+)$/);
        const sno = snoMatch ? snoMatch[1] : String(items.length + 1);
        const particulars = (snoMatch ? snoMatch[2] : nameCombined).trim();
        if (!particulars) continue;

        // Verify or infer exact GST rate from billingDistToRet & gstAmountPerCtn
        let inferredGstRate = currentGstRate;
        if (billingDistToRet > 0 && gstAmountPerCtn > 0) {
          const ratio = (gstAmountPerCtn / billingDistToRet) * 100;
          if (Math.abs(ratio - 18) < 1.2) inferredGstRate = 18;
          else if (Math.abs(ratio - 12) < 1.2) inferredGstRate = 12;
          else if (Math.abs(ratio - 5) < 1.2) inferredGstRate = 5;
          else if (Math.abs(ratio - 28) < 1.2) inferredGstRate = 28;
        }

        hasMultiTierPricing = true;
        items.push({
          id: `${items.length + 1}-${slugify(particulars)}-${slugify(size)}`,
          sno,
          particulars,
          category: currentCategory,
          size,
          packingType,
          pcsPerCarton: pcsParsed.pcsPerCarton,
          pcsLabel: pcsParsed.pcsLabel,
          billingCoToSS,
          ssMargin,
          billingSSToDist,
          distMargin,
          billingDistToRet,
          gstRate: inferredGstRate,
          gstAmountPerCtn,
          retailPerCtn,
          retailPerPc,
          mrpPerPc,
          defaultQty: 0,
        });
        continue;
      }

      // Simpler generic PDF table fallback (4–8 numeric columns: e.g. Qty/Pcs, Billing/Price, Tax/GST, Retail, MRP)
      if (trailingNumbers.length >= 4 && trailingNumbers.length < 9) {
        const nums = trailingNumbers.map((t) => t.value);
        const leftText = cells
          .slice(0, trailingNumbers[0].index)
          .map((c) => c.str)
          .join(' ')
          .trim();
        if (!leftText || leftText.length < 2) continue;

        const snoMatch = leftText.match(/^(\d{1,3})\s+(.+)$/);
        const sno = snoMatch ? snoMatch[1] : String(items.length + 1);
        const particulars = (snoMatch ? snoMatch[2] : leftText).trim();

        const mrpPerPc = nums[nums.length - 1];
        const retailPerPc = nums[nums.length - 2];
        const retailPerCtn = nums[nums.length - 3];
        const gstAmountPerCtn = nums.length >= 5 ? nums[nums.length - 4] : round2((retailPerCtn * currentGstRate) / (100 + currentGstRate));
        const billingDistToRet = nums.length >= 5 ? round2(retailPerCtn - gstAmountPerCtn) : round2(retailPerCtn - gstAmountPerCtn);
        const pcsPerCarton = retailPerPc > 0 ? Math.max(1, Math.round(retailPerCtn / retailPerPc)) : 1;

        items.push({
          id: `${items.length + 1}-${slugify(particulars)}`,
          sno,
          particulars,
          category: currentCategory,
          size: '',
          packingType: 'Carton',
          pcsPerCarton,
          pcsLabel: String(pcsPerCarton),
          billingDistToRet,
          gstRate: currentGstRate,
          gstAmountPerCtn,
          retailPerCtn,
          retailPerPc,
          mrpPerPc,
          defaultQty: 0,
        });
      }
    }
  }

  const categories = Array.from(new Set(items.map((item) => item.category)));
  return {
    fileName,
    documentTitle,
    effectiveDate,
    items,
    categories,
    hasMultiTierPricing,
  };
}

/**
 * Parses CSV, XLSX, or XLS spreadsheets via SheetJS with flexible header detection.
 */
function parseSpreadsheetBulkFile(buffer: ArrayBuffer, fileName: string): BulkParseResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      fileName,
      items: [],
      categories: [],
      hasMultiTierPricing: false,
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  // Find the header row (first row containing at least 2 recognized column keywords)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(rawRows.length, 20); i++) {
    const rowText = rawRows[i].map((c) => String(c ?? '').toLowerCase()).join(' | ');
    let score = 0;
    if (/particular|item|product|sku|name|description/.test(rowText)) score++;
    if (/mrp|retail|price|rate|billing/.test(rowText)) score++;
    if (/gst|tax|qty|quantity|carton|pcs|size/.test(rowText)) score++;
    if (score >= 2) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    headerRowIdx = 0;
  }

  // Merge up to 2 rows if a two-line Excel header is used
  const headerRowA = (rawRows[headerRowIdx] ?? []).map((c) => String(c ?? '').trim());
  const nextRow = rawRows[headerRowIdx + 1] ?? [];
  const nextRowLooksLikeSubheader =
    nextRow.some((c) => /co\.?\s*to|dist|per\s*ctn|per\s*pc|packing|carton|5%|18%/i.test(String(c ?? ''))) &&
    !nextRow.some((c) => parseNumber(c) !== null && Number(c) > 50);

  const headers = headerRowA.map((h, idx) => {
    const sub = nextRowLooksLikeSubheader ? String(nextRow[idx] ?? '').trim() : '';
    return `${h} ${sub}`.trim().toLowerCase();
  });

  const findCol = (patterns: RegExp[], exclude?: RegExp): number => {
    for (const pattern of patterns) {
      const idx = headers.findIndex(
        (h) => pattern.test(h) && (!exclude || !exclude.test(h))
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colSno = findCol([/^s\.?\s*no/, /serial/, /^sr/]);
  const colName = findCol([/particular/, /product/, /item\s*name/, /^item$/, /^name$/, /description/, /sku/]);
  const colCategory = findCol([/category/, /group/, /brand/, /section/]);
  const colSize = findCol([/size/, /weight/, /gram/, /pack\s*size/, /net\s*wt/]);
  const colPacking = findCol([/packing/, /pack\s*type/, /container/, /type\s*of/]);
  const colPcs = findCol([/pcs/, /pieces/, /units?\s*per/, /pack\s*qty/, /in\s*carton/]);
  const colQty = findCol([/^order\s*qty/, /^qty/, /quantity/, /cartons?$/], /pcs|in\s*carton|per\s*ctn/);
  const colCoToSS = findCol([/co\.?\s*to\s*ss/, /super\s*stockist\s*price/, /ss\s*billing/]);
  const colSSMar = findCol([/ss\s*mar/]);
  const colSSToDist = findCol([/ss\.?\s*to\s*dist/, /distributor\s*price/, /dist\s*billing/]);
  const colDistMar = findCol([/dist.*mar/]);
  const colDistToRet = findCol([
    /dist.*to\s*ret/,
    /billing\s*price/,
    /base\s*price/,
    /taxable/,
    /wholesale\s*price/,
    /unit\s*price/,
    /^price$/,
    /^rate$/,
  ]);
  const colGstRate = findCol([/gst\s*%|tax\s*%|gst\s*rate|tax\s*rate/]);
  const colGstAmt = findCol([/gst\s*amount|tax\s*amount|^gst\s*@|^gst$|^tax$/]);
  const colRetailCtn = findCol([/retail.*ctn/, /retail.*carton/, /landing.*ctn/, /ctn.*price/]);
  const colRetailPc = findCol([/retail.*pc/, /retail.*piece/, /retail\s*price/, /landing.*pc/]);
  const colMrp = findCol([/mrp/]);

  const dataStart = nextRowLooksLikeSubheader ? headerRowIdx + 2 : headerRowIdx + 1;
  let currentCategory = 'Uploaded Sheet';
  let defaultGstFromHeader = 5;
  const gstHeaderJoined = headers.join(' ');
  const gstHeaderMatch = gstHeaderJoined.match(/gst\s*@?\s*(5|12|18|28)/i);
  if (gstHeaderMatch) {
    defaultGstFromHeader = Number(gstHeaderMatch[1]);
  }

  const items: BulkPriceListItem[] = [];
  let hasMultiTierPricing = false;

  for (let r = dataStart; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

    const nameRaw = String(row[colName !== -1 ? colName : 1] ?? '').trim();
    const rowText = row.map((c) => String(c ?? '').trim()).join(' ');

    // Detect inline category separator rows inside Excel sheets
    if (nameRaw && row.filter((c) => parseNumber(c) !== null).length === 0) {
      if (!/terms|payment|company|s\.?\s*no|particulars/i.test(rowText)) {
        currentCategory = formatCategoryLabel(nameRaw);
      }
      continue;
    }

    if (!nameRaw || /particulars|s\.?\s*no|total$/i.test(nameRaw)) continue;

    const sno = colSno !== -1 ? String(row[colSno] ?? '').trim() || String(items.length + 1) : String(items.length + 1);
    const category =
      colCategory !== -1 && String(row[colCategory] ?? '').trim()
        ? String(row[colCategory]).trim()
        : currentCategory;
    const size = colSize !== -1 ? String(row[colSize] ?? '').trim() : '';
    const packingType = colPacking !== -1 ? String(row[colPacking] ?? '').trim() : 'Carton';

    const pcsRaw = colPcs !== -1 ? String(row[colPcs] ?? '').trim() : '';
    const pcsParsed = parsePcsCount(pcsRaw) ?? { pcsPerCarton: 1, pcsLabel: '1' };

    const qtyParsed = colQty !== -1 ? parseNumber(row[colQty]) : null;
    const defaultQty = qtyParsed !== null && qtyParsed > 0 ? Math.min(500, Math.round(qtyParsed)) : 0;

    const billingCoToSS = colCoToSS !== -1 ? parseNumber(row[colCoToSS]) ?? undefined : undefined;
    const ssMargin = colSSMar !== -1 ? parseNumber(row[colSSMar]) ?? undefined : undefined;
    const billingSSToDist = colSSToDist !== -1 ? parseNumber(row[colSSToDist]) ?? undefined : undefined;
    const distMargin = colDistMar !== -1 ? parseNumber(row[colDistMar]) ?? undefined : undefined;
    if (billingCoToSS || billingSSToDist) hasMultiTierPricing = true;

    let billingDistToRet = colDistToRet !== -1 ? parseNumber(row[colDistToRet]) ?? 0 : 0;
    let gstRate = colGstRate !== -1 ? parseNumber(row[colGstRate]) ?? defaultGstFromHeader : defaultGstFromHeader;
    let gstAmountPerCtn = colGstAmt !== -1 ? parseNumber(row[colGstAmt]) ?? 0 : 0;
    let retailPerCtn = colRetailCtn !== -1 ? parseNumber(row[colRetailCtn]) ?? 0 : 0;
    let retailPerPc = colRetailPc !== -1 ? parseNumber(row[colRetailPc]) ?? 0 : 0;
    let mrpPerPc = colMrp !== -1 ? parseNumber(row[colMrp]) ?? 0 : 0;

    // Auto-derive missing values gracefully so even minimal spreadsheets work cleanly
    if (retailPerCtn <= 0 && retailPerPc > 0) {
      retailPerCtn = round2(retailPerPc * pcsParsed.pcsPerCarton);
    }
    if (billingDistToRet <= 0 && retailPerCtn > 0) {
      billingDistToRet =
        gstAmountPerCtn > 0
          ? round2(retailPerCtn - gstAmountPerCtn)
          : round2(retailPerCtn / (1 + gstRate / 100));
    }
    if (gstAmountPerCtn <= 0 && billingDistToRet > 0) {
      gstAmountPerCtn = round2((billingDistToRet * gstRate) / 100);
    } else if (billingDistToRet > 0 && gstAmountPerCtn > 0 && colGstRate === -1) {
      const ratio = (gstAmountPerCtn / billingDistToRet) * 100;
      if (Math.abs(ratio - 18) < 1.2) gstRate = 18;
      else if (Math.abs(ratio - 12) < 1.2) gstRate = 12;
      else if (Math.abs(ratio - 5) < 1.2) gstRate = 5;
      else if (Math.abs(ratio - 28) < 1.2) gstRate = 28;
      else gstRate = round2(ratio);
    }
    if (retailPerCtn <= 0 && billingDistToRet > 0) {
      retailPerCtn = round2(billingDistToRet + gstAmountPerCtn);
    }
    if (retailPerPc <= 0 && retailPerCtn > 0) {
      retailPerPc = round2(retailPerCtn / Math.max(1, pcsParsed.pcsPerCarton));
    }
    if (mrpPerPc <= 0) {
      mrpPerPc = retailPerPc;
    }

    if (retailPerCtn <= 0 && billingDistToRet <= 0) continue;

    items.push({
      id: `${items.length + 1}-${slugify(nameRaw)}-${slugify(size)}`,
      sno,
      particulars: nameRaw,
      category,
      size,
      packingType,
      pcsPerCarton: pcsParsed.pcsPerCarton,
      pcsLabel: pcsParsed.pcsLabel,
      billingCoToSS,
      ssMargin,
      billingSSToDist,
      distMargin,
      billingDistToRet: round2(billingDistToRet),
      gstRate,
      gstAmountPerCtn: round2(gstAmountPerCtn),
      retailPerCtn: round2(retailPerCtn),
      retailPerPc: round2(retailPerPc),
      mrpPerPc: round2(mrpPerPc),
      defaultQty,
    });
  }

  const categories = Array.from(new Set(items.map((item) => item.category)));
  return {
    fileName,
    items,
    categories,
    hasMultiTierPricing,
  };
}

export async function parseBulkOrderFile(file: File): Promise<BulkParseResult> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfBulkFile(buffer, file.name);
  }
  if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv') ||
    file.type.includes('spreadsheet') ||
    file.type.includes('csv') ||
    file.type.includes('excel')
  ) {
    return parseSpreadsheetBulkFile(buffer, file.name);
  }

  throw new Error('Unsupported file format. Please upload a PDF, Excel (.xlsx/.xls), or CSV price list.');
}

export async function loadSamplePriceListPdf(): Promise<BulkParseResult> {
  const res = await fetch(SAMPLE_PRICE_LIST_URL);
  if (!res.ok) {
    throw new Error('Could not load the sample PDF price list.');
  }
  const buffer = await res.arrayBuffer();
  return parsePdfBulkFile(buffer, SAMPLE_PRICE_LIST_NAME);
}

export interface CustomerQtyUploadMatchResult {
  fileName: string;
  matchedQuantities: Record<string, number>;
  matchedCount: number;
  unmatchedRows: string[];
}

function normalizeMatchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMasterItemMatch(
  masterItems: BulkPriceListItem[],
  snoRaw: string,
  nameRaw: string,
  sizeRaw: string
): BulkPriceListItem | undefined {
  const normName = normalizeMatchText(nameRaw);
  const normSize = normalizeMatchText(sizeRaw);
  const cleanSno = snoRaw.trim();

  // 1. Exact S.No + normalized name + size match (note: PDF has duplicate S.No like "8" & "14")
  if (cleanSno && normName) {
    const exactSnoNameSize = masterItems.find(
      (item) =>
        item.sno === cleanSno &&
        normalizeMatchText(item.particulars) === normName &&
        (!normSize || normalizeMatchText(item.size) === normSize)
    );
    if (exactSnoNameSize) return exactSnoNameSize;
  }

  // 2. Exact normalized name + size match
  if (normName && normSize) {
    const exactNameSize = masterItems.find(
      (item) =>
        normalizeMatchText(item.particulars) === normName &&
        normalizeMatchText(item.size) === normSize
    );
    if (exactNameSize) return exactNameSize;
  }

  // 3. Exact normalized name (or combined "name size" in a single Item column)
  if (normName) {
    const exactCombined = masterItems.find((item) => {
      const itemFull = normalizeMatchText(`${item.particulars} ${item.size}`);
      return itemFull === normName || normalizeMatchText(item.particulars) === normName;
    });
    if (exactCombined) return exactCombined;
  }

  // 4. Token-overlap fuzzy match (respecting size when supplied)
  if (normName) {
    const queryTokens = normName.split(' ').filter((t) => t.length >= 2);
    let bestItem: BulkPriceListItem | undefined;
    let bestScore = 0;

    for (const item of masterItems) {
      const targetName = normalizeMatchText(item.particulars);
      const targetSize = normalizeMatchText(item.size);
      const targetCombined = `${targetName} ${targetSize}`.trim();

      if (normSize && targetSize && !targetSize.includes(normSize) && !normSize.includes(targetSize)) {
        continue;
      }

      let score = 0;
      for (const token of queryTokens) {
        if (targetCombined.includes(token)) score += 1;
      }
      if (cleanSno && item.sno === cleanSno) score += 0.5;

      const ratio = queryTokens.length > 0 ? score / queryTokens.length : 0;
      if (ratio >= 0.6 && score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }
    if (bestItem) return bestItem;
  }

  // 5. Fallback: unique S.No match when only S.No + Qty was uploaded
  if (cleanSno) {
    const snoMatches = masterItems.filter((item) => item.sno === cleanSno);
    if (snoMatches.length === 1) return snoMatches[0];
  }

  return undefined;
}

/**
 * Generates a customer-facing CSV order template containing ONLY Item & Qty columns (no prices/margins).
 * Customers fill in Order Qty (Cartons) and upload — the system calculates all prices, GST, and MRP.
 */
export function generateCustomerOrderQtyCsvTemplate(masterItems: BulkPriceListItem[]): string {
  const headers = [
    'S.No.',
    'Particulars',
    'Category',
    'Size',
    'Type of Packing',
    'Pcs. In Carton',
    'Order Qty (Cartons)',
  ];

  const rows = masterItems.map((item) => [
    item.sno,
    item.particulars,
    item.category,
    item.size,
    item.packingType,
    item.pcsLabel,
    0,
  ]);

  return [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    ),
  ].join('\n');
}

/**
 * Parses a customer-uploaded CSV or Excel sheet containing ONLY Item + Qty (cartons)
 * and maps it onto the system's master price list so all pricing & tax are computed by the system.
 */
export async function parseCustomerOrderQtyFile(
  file: File,
  masterItems: BulkPriceListItem[]
): Promise<CustomerQtyUploadMatchResult> {
  const lower = file.name.toLowerCase();
  if (
    !lower.endsWith('.csv') &&
    !lower.endsWith('.xlsx') &&
    !lower.endsWith('.xls') &&
    !file.type.includes('csv') &&
    !file.type.includes('spreadsheet') &&
    !file.type.includes('excel')
  ) {
    throw new Error(
      'Please upload a CSV or Excel (.xlsx / .xls) file with Item and Qty columns. Download the template to get started.'
    );
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { fileName: file.name, matchedQuantities: {}, matchedCount: 0, unmatchedRows: [] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
    const rowText = rawRows[i].map((c) => String(c ?? '').toLowerCase()).join(' | ');
    if (/(particular|item|product|sku|name)/.test(rowText) && /(qty|quantity|carton|ctn|order)/.test(rowText)) {
      headerRowIdx = i;
      break;
    }
  }

  const headers = (rawRows[headerRowIdx] ?? []).map((c) => String(c ?? '').trim().toLowerCase());
  const findCol = (patterns: RegExp[], exclude?: RegExp): number => {
    for (const pattern of patterns) {
      const idx = headers.findIndex((h) => pattern.test(h) && (!exclude || !exclude.test(h)));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colSno = findCol([/^s\.?\s*no/, /^sr/, /serial/]);
  const colName = findCol([/particular/, /item/, /product/, /sku/, /name/, /description/]);
  const colSize = findCol([/size/, /weight/, /gram/, /pack\s*size/]);
  const colQty = findCol(
    [/order\s*qty/, /^qty/, /quantity/, /cartons?/, /^ctn/],
    /pcs|in\s*carton|per\s*ctn/
  );

  // Fallback for simple 2-column sheets (Column A = Item, Column B = Qty)
  const effectiveNameCol = colName !== -1 ? colName : headers.length <= 3 ? 0 : 1;
  const effectiveQtyCol = colQty !== -1 ? colQty : headers.length - 1;

  const matchedQuantities: Record<string, number> = {};
  const unmatchedRows: string[] = [];

  for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;

    const qtyNum = parseNumber(row[effectiveQtyCol]);
    if (qtyNum === null || qtyNum <= 0) continue;

    const snoRaw = colSno !== -1 ? String(row[colSno] ?? '').trim() : '';
    const nameRaw = String(row[effectiveNameCol] ?? '').trim();
    const sizeRaw = colSize !== -1 ? String(row[colSize] ?? '').trim() : '';
    if (!nameRaw && !snoRaw) continue;

    const matched = findMasterItemMatch(masterItems, snoRaw, nameRaw, sizeRaw);
    if (matched) {
      const safeQty = Math.max(1, Math.min(500, Math.round(qtyNum)));
      matchedQuantities[matched.id] = Math.min(500, (matchedQuantities[matched.id] ?? 0) + safeQty);
    } else {
      unmatchedRows.push(`${nameRaw || `Row ${r + 1}`}${sizeRaw ? ` (${sizeRaw})` : ''}`);
    }
  }

  return {
    fileName: file.name,
    matchedQuantities,
    matchedCount: Object.keys(matchedQuantities).length,
    unmatchedRows,
  };
}

export function generateBulkOrderCsvTemplate(): string {
  const headers = [
    'S.No.',
    'Particulars',
    'Category',
    'Size',
    'Type of Packing',
    'Pcs. In Carton',
    'Order Qty',
    'Billing Price Co. To SS.',
    'SS Mar.@8%',
    'Billing Price SS. To Dist.',
    'Distributor Mar.@8%',
    'Billing Price Dist To Ret.',
    'GST %',
    'GST @',
    'Retail Per Ctn.',
    'Retail Per Pc.',
    'MRP Per Pc.',
  ];
  const sampleRows = [
    [1, 'MIXED (Premium)', 'NIBBLES PICKLE', '400 GMS.', 'PET BOTTLE', 24, 2, 1371.74, 109.74, 1481.48, 118.52, 1600.0, 5, 80.0, 1680, 70, 110],
    [2, 'MANGO (Premium)', 'NIBBLES PICKLE', '900 GMS', 'PET JAR', 12, 3, 1126.79, 90.14, 1216.93, 97.35, 1314.29, 5, 65.71, 1380, 115, 180],
    [3, 'AMLA MURABBA', 'NIBBLES MURABBA', '1 KG.', 'PET JAR', 12, 1, 1665.69, 133.25, 1798.94, 143.92, 1943.0, 5, 97.14, 2040, 170, 240],
    [4, 'TOMATO KETCHUP', 'NIBBLES SAUCES', '500 GMS', 'GLASS BTL', 12, 2, 627.08, 50.17, 677.25, 54.18, 731.43, 5, 36.57, 768, 64, 90],
    [5, 'VINEGAR', 'NIBBLES VINEGAR', '1LTR', 'PLASTIC BTL', 12, 2, 470.81, 37.66, 508.47, 40.68, 549.15, 18, 98.85, 648, 54, 85],
  ];

  return [
    headers.join(','),
    ...sampleRows.map((row) =>
      row
        .map((cell) => {
          const s = String(cell);
          return s.includes(',') ? `"${s}"` : s;
        })
        .join(',')
    ),
  ].join('\n');
}
