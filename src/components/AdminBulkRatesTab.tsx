import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  FileSpreadsheet,
  Lock,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import {
  B2B_MIN_ORDER_VALUE,
  formatINRPrecise,
  parseBulkOrderFile,
  type BulkParseResult,
} from '../lib/bulkOrderParser';

interface AdminBulkRatesTabProps {
  masterSheet: BulkParseResult | null;
  loading: boolean;
  onReplaceMasterSheet: (sheet: BulkParseResult) => void;
  onResetMasterSheet: () => Promise<void>;
}

export function AdminBulkRatesTab({
  masterSheet,
  loading,
  onReplaceMasterSheet,
  onResetMasterSheet,
}: AdminBulkRatesTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (!masterSheet) return [];
    const q = searchQuery.trim().toLowerCase();
    return masterSheet.items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.particulars.toLowerCase().includes(q) ||
        item.size.toLowerCase().includes(q) ||
        item.packingType.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.sno.toLowerCase().includes(q)
      );
    });
  }, [masterSheet, searchQuery, categoryFilter]);

  const handleUploadMasterRateSheet = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setError(null);
    setStatusMessage(null);
    try {
      const parsed = await parseBulkOrderFile(file);
      if (parsed.items.length === 0) {
        setError(
          'No valid wholesale price rows were detected. Upload a tabular PDF, Excel (.xlsx/.xls), or CSV price list.'
        );
        return;
      }
      onReplaceMasterSheet(parsed);
      setCategoryFilter('all');
      setStatusMessage(
        `Loaded ${parsed.items.length} SKUs from "${file.name}". Customers will automatically see only their selected tier rates.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse uploaded price list.');
    } finally {
      setUploading(false);
    }
  };

  const handleReset = async () => {
    setUploading(true);
    setError(null);
    setStatusMessage(null);
    try {
      await onResetMasterSheet();
      setCategoryFilter('all');
      setStatusMessage('Restored default Nibbles SS Price List (Pan India).');
    } catch {
      setError('Could not reload the default price list PDF.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.xlsx,.xls,.csv"
        onChange={(e) => {
          void handleUploadMasterRateSheet(e);
        }}
        className="hidden"
      />

      {/* Confidential Admin Banner + Controls */}
      <div className="p-4 rounded-xl bg-white border border-[#171918]/10 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#151B19] text-[#7FE0D4] text-[10px] font-semibold uppercase tracking-[0.06em]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                Admin Only
              </span>
              <h3 className="text-sm font-bold text-[#171918]">
                Master B2B Rate Ladder (SS · Distributor · Retailer)
              </h3>
            </div>
            <p className="text-xs text-[#5C6360]">
              Full multi-tier pricing &amp; margins are visible strictly to Admin. Customers
              automatically receive <strong className="text-[#171918]">Retailer</strong> rates at{' '}
              <span className="font-mono font-semibold text-[#171918]">
                {formatINRPrecise(B2B_MIN_ORDER_VALUE)}+
              </span>
              , <strong className="text-[#171918]">Distributor</strong> rates at{' '}
              <span className="font-mono font-semibold text-[#171918]">₹30,000+</span>, and{' '}
              <strong className="text-[#171918]">SS</strong> rates at{' '}
              <span className="font-mono font-semibold text-[#171918]">₹50,000+</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading || loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007A6E] text-white text-xs font-semibold hover:bg-[#00635A] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploading ? 'Parsing...' : 'Upload Master Rate Sheet (PDF/Excel)'}</span>
            </button>
            <button
              type="button"
              disabled={uploading || loading}
              onClick={() => {
                void handleReset();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#171918]/15 text-xs font-medium text-[#4A504D] hover:bg-[#FAF9F6] cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Default PDF</span>
            </button>
          </div>
        </div>

        {masterSheet && (
          <div className="pt-3 border-t border-[#171918]/8 flex flex-wrap items-center justify-between gap-2.5">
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
              {masterSheet.categories.length > 1 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter B2B rates by category"
                  className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                >
                  <option value="all">All Categories ({masterSheet.items.length})</option>
                  {masterSheet.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} ({masterSheet.items.filter((i) => i.category === cat).length})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="text-[11px] text-[#5C6360] flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#007A6E]" aria-hidden="true" />
              <span className="font-medium text-[#171918]">{masterSheet.fileName}</span>
              <span>· {masterSheet.items.length} SKUs</span>
              {masterSheet.effectiveDate && <span>· Eff. {masterSheet.effectiveDate}</span>}
            </div>
          </div>
        )}

        {error && (
          <p className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
            {error}
          </p>
        )}
        {statusMessage && (
          <p className="p-2.5 rounded-lg bg-[#007A6E]/8 border border-[#007A6E]/25 text-xs text-[#00635A] font-medium">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Full Confidential 13-Column Rate Table */}
      {loading ? (
        <div className="p-10 text-center bg-white rounded-xl border border-[#171918]/10 text-xs text-[#5C6360]">
          Loading master B2B price list...
        </div>
      ) : !masterSheet || filteredItems.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-xl border border-[#171918]/10 text-xs text-[#5C6360]">
          No B2B rate entries match your current filter.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-[#171918]/10">
          <table className="w-full text-left border-collapse text-xs min-w-[1320px]">
            <thead className="bg-[#FAF9F6] border-b border-[#171918]/12 text-[10px] uppercase tracking-[0.05em] text-[#5C6360]">
              <tr>
                <th className="py-2.5 px-2.5 font-semibold w-10">S.No</th>
                <th className="py-2.5 px-3 font-semibold min-w-[175px] sticky left-0 z-10 bg-[#FAF9F6] border-r border-[#171918]/8">
                  Particulars
                </th>
                <th className="py-2.5 px-2 font-semibold whitespace-nowrap">Size</th>
                <th className="py-2.5 px-2 font-semibold whitespace-nowrap">Type of Packing</th>
                <th className="py-2.5 px-2 font-semibold text-center whitespace-nowrap">
                  Pcs. in Carton
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Billing Price
                  <span className="block text-[9px] font-normal">Co. to SS.</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  SS Mar.
                  <span className="block text-[9px] font-normal">@8%</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Billing Price
                  <span className="block text-[9px] font-normal">SS. to Dist.</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Distributor
                  <span className="block text-[9px] font-normal">Mar.@8%</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Billing Price
                  <span className="block text-[9px] font-normal">Dist To Ret.</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  GST @
                  <span className="block text-[9px] font-normal">5% / 18%</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Retail
                  <span className="block text-[9px] font-normal">Per Ctn.</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  Retail
                  <span className="block text-[9px] font-normal">Per Pc.</span>
                </th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">
                  MRP
                  <span className="block text-[9px] font-normal">Per Pc.</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171918]/8">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-2 px-2.5 font-mono text-[#5C6360] tabular-nums">
                    {item.sno}
                  </td>
                  <td className="py-2 px-3 sticky left-0 bg-white border-r border-[#171918]/8">
                    <p className="font-semibold text-[#171918] leading-snug">{item.particulars}</p>
                    <span className="inline-block mt-0.5 px-1.5 rounded bg-[#EFECE5] text-[#4A504D] text-[10px]">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-[#171918] whitespace-nowrap font-medium">
                    {item.size || '—'}
                  </td>
                  <td className="py-2 px-2 text-[#4A504D] whitespace-nowrap">
                    {item.packingType || '—'}
                  </td>
                  <td className="py-2 px-2 text-center font-mono font-medium text-[#171918] tabular-nums">
                    {item.pcsLabel}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#171918] whitespace-nowrap">
                    {typeof item.billingCoToSS === 'number'
                      ? formatINRPrecise(item.billingCoToSS)
                      : '—'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#5C6360] whitespace-nowrap">
                    {typeof item.ssMargin === 'number' ? formatINRPrecise(item.ssMargin) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#171918] whitespace-nowrap">
                    {typeof item.billingSSToDist === 'number'
                      ? formatINRPrecise(item.billingSSToDist)
                      : '—'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#5C6360] whitespace-nowrap">
                    {typeof item.distMargin === 'number' ? formatINRPrecise(item.distMargin) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[#171918] whitespace-nowrap">
                    {formatINRPrecise(item.billingDistToRet)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    <span className="inline-block px-1 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] text-[10px] font-semibold mr-1">
                      {item.gstRate}%
                    </span>
                    <span className="text-[#4A504D]">{formatINRPrecise(item.gstAmountPerCtn)}</span>
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[#007A6E] whitespace-nowrap">
                    {formatINRPrecise(item.retailPerCtn)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[#171918] whitespace-nowrap">
                    {formatINRPrecise(item.retailPerPc)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[#171918] whitespace-nowrap">
                    {formatINRPrecise(item.mrpPerPc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
