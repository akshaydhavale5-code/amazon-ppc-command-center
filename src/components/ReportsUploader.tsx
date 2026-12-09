import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Lock,
  Rocket,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import {
  BusinessReportRow,
  PlacementRow,
  ProductMasterItem,
  SearchTermRow,
} from '../types/amazon';
import { exportStarterLaunchBulkCsv } from '../utils/csvExport';
import {
  parseBusinessReportRows,
  parsePlacementReportRows,
  parseProductMasterRows,
  parseSearchTermReportRows,
  readSpreadsheetRows,
} from '../utils/parsers';

interface ReportsUploaderProps {
  productMaster: ProductMasterItem[];
  pilotSkus: ProductMasterItem[];
  searchTermsCount: number;
  placementsCount: number;
  businessReportsCount: number;
  usingSampleData: boolean;
  onProductMasterLoaded: (items: ProductMasterItem[]) => void;
  onSearchTermsLoaded: (rows: SearchTermRow[]) => void;
  onPlacementsLoaded: (rows: PlacementRow[]) => void;
  onBusinessReportsLoaded: (rows: BusinessReportRow[]) => void;
  onResetSampleData: () => void;
}

type UploadKey = 'master' | 'searchTerms' | 'placements' | 'business';

export const ReportsUploader: React.FC<ReportsUploaderProps> = ({
  productMaster,
  pilotSkus,
  searchTermsCount,
  placementsCount,
  businessReportsCount,
  usingSampleData,
  onProductMasterLoaded,
  onSearchTermsLoaded,
  onPlacementsLoaded,
  onBusinessReportsLoaded,
  onResetSampleData,
}) => {
  const [statusMap, setStatusMap] = useState<
    Record<UploadKey, { ok?: string; error?: string; loading?: boolean }>
  >({
    master: {},
    searchTerms: {},
    placements: {},
    business: {},
  });

  const handleFile = async (key: UploadKey, file: File | undefined) => {
    if (!file) return;
    setStatusMap((prev) => ({ ...prev, [key]: { loading: true } }));

    try {
      const rows = await readSpreadsheetRows(file);
      if (key === 'master') {
        const items = parseProductMasterRows(rows, productMaster);
        onProductMasterLoaded(items);
        setStatusMap((prev) => ({
          ...prev,
          master: { ok: `Loaded ${items.length} SKUs from "${file.name}" locally.` },
        }));
      } else if (key === 'searchTerms') {
        const parsed = parseSearchTermReportRows(rows, productMaster);
        onSearchTermsLoaded(parsed);
        setStatusMap((prev) => ({
          ...prev,
          searchTerms: { ok: `Parsed ${parsed.length} search term rows from "${file.name}".` },
        }));
      } else if (key === 'placements') {
        const parsed = parsePlacementReportRows(rows, productMaster);
        onPlacementsLoaded(parsed);
        setStatusMap((prev) => ({
          ...prev,
          placements: { ok: `Parsed ${parsed.length} placement rows from "${file.name}".` },
        }));
      } else if (key === 'business') {
        const parsed = parseBusinessReportRows(rows, productMaster);
        onBusinessReportsLoaded(parsed);
        setStatusMap((prev) => ({
          ...prev,
          business: { ok: `Parsed ${parsed.length} Child ASIN rows from "${file.name}".` },
        }));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse file.';
      setStatusMap((prev) => ({ ...prev, [key]: { error: message } }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Local-Only Security Guarantee */}
      <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              100% Client-Side Local File Parsing (Zero Server Uploads)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              All CSV, TSV, and XLSX files from Seller Central & Product Master are parsed strictly inside your browser&apos;s memory. Formulas are disabled during parsing and no data ever leaves your machine.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetSampleData}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restore Demo Data
        </button>
      </div>

      {/* Staged Zero-Waste Pre-Launch & Day-1 Bulk Launcher */}
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Rocket className="h-4 w-4 text-indigo-500" />
              Staged Zero-Waste Launch SOP & Day-1 Bulk Campaign Generator
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              With 0–5 reviews and 1–3 basic photos, complete Days 1–3 listing fixes before uploading the Day-1 Starter Bulk CSV (₹300/day/SKU: ₹150 Low-Bid Auto + ₹150 Phrase Core + Starter Negatives).
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportStarterLaunchBulkCsv(pilotSkus)}
            disabled={pilotSkus.length === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Download Day-1 Starter Bulk CSV ({pilotSkus.length} SKUs)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3">
            <div className="font-semibold text-amber-600 dark:text-amber-300">
              Day 0: Account & Easy Ship Gate
            </div>
            <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>Clear ₹14K balance & verify Account Health = Healthy</li>
              <li>Confirm Easy Ship pickup schedule & &gt;15 days stock</li>
              <li>Verify Buy Box is active on all 5 pilot ASINs</li>
            </ul>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3">
            <div className="font-semibold text-sky-600 dark:text-sky-300">
              Days 1–3: Listing Trust & CVR Fix
            </div>
            <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>Expand gallery to 5–7 slots (NABL COA + FSSAI/AYUSH + Dosage)</li>
              <li>Publish Brand Story + A+ Content comparison table</li>
              <li>Turn on 5% green Clip Coupon + Subscribe & Save + Vine</li>
            </ul>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3">
            <div className="font-semibold text-emerald-600 dark:text-emerald-300">
              Day 4+: Upload Bulk Starter CSV
            </div>
            <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>Ads Console → Bulk Operations → Upload downloaded CSV</li>
              <li>Verify Auto campaigns use Dynamic Down Only (₹8 bid)</li>
              <li>Wait 7 days, then export Search Term Report to negate ≥8-click bleeders</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Current Active Dataset Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatusPill
          title="Product Master Catalog"
          count={`${productMaster.length} SKUs`}
          detail={usingSampleData ? 'Sanitized Demo Data' : 'Live Local Data'}
        />
        <StatusPill
          title="SP Search Term Rows"
          count={`${searchTermsCount} rows`}
          detail={usingSampleData ? 'Sample Pilot Data' : 'Live Uploaded Data'}
        />
        <StatusPill
          title="Placement Performance"
          count={`${placementsCount} rows`}
          detail="Top of Search / Product Pages"
        />
        <StatusPill
          title="Business Report (Child)"
          count={`${businessReportsCount} ASINs`}
          detail="Sessions & Unit Session %"
        />
      </div>

      {/* 4 Drag-and-Drop Uploaders */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <DropZoneCard
          title="1. Product Master or Active Listings Report"
          subtitle="Upload your local Product Master (.csv/.xlsx) OR Seller Central Active/Category Listings Report to sync SKUs, ASINs, Stock & COGS."
          expectedCols="SKU ID / seller-sku, ASIN / asin1, Product Name / item-name, Cost Price (₹), GST %, Amazon Price (₹), Stock / quantity, RTO %"
          status={statusMap.master}
          onFile={(f) => handleFile('master', f)}
        />
        <DropZoneCard
          title="2. Sponsored Products Search Term Report"
          subtitle="Amazon Ads Console → Measurement & Reporting → Sponsored Products → Search term report (.xlsx / .csv)."
          expectedCols="Campaign Name, Ad Group Name, Customer Search Term, Match Type, Impressions, Clicks, Spend, 7 Day Total Orders (#), 7 Day Total Sales"
          status={statusMap.searchTerms}
          onFile={(f) => handleFile('searchTerms', f)}
        />
        <DropZoneCard
          title="3. Campaign & Placement Performance Report"
          subtitle="Amazon Ads Console → Placement report (.xlsx / .csv) to optimize Top of Search vs Product Pages modifiers."
          expectedCols="Campaign Name, Placement, Bid Adjustment, Impressions, Clicks, Spend, 7 Day Total Orders (#), 7 Day Total Sales"
          status={statusMap.placements}
          onFile={(f) => handleFile('placements', f)}
        />
        <DropZoneCard
          title="4. Business Report (Detail Page Sales & Traffic)"
          subtitle="Seller Central → Reports → Business Reports → Detail Page Sales and Traffic by Child Item (.csv)."
          expectedCols="(Child) ASIN, SKU, Sessions - Total, Page Views - Total, Featured Offer (Buy Box) Percentage, Units Ordered, Unit Session Percentage, Ordered Product Sales"
          status={statusMap.business}
          onFile={(f) => handleFile('business', f)}
        />
      </div>

      {/* Click-by-Click Seller Central Report Navigation Guide */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4 text-indigo-500" />
          How to Download Each Report from Amazon.in Seller Central (Click-by-Click)
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          {[
            {
              name: 'Category Listings Report (Pre-Launch Listing Audit)',
              path: 'Seller Central Menu (☰) → Reports → Inventory Reports → Select "Category Listings Report" (or "Active Listings Report") → Request Report → Download',
              freq: 'Once before launch (share here or upload to sync ASINs & stock)',
            },
            {
              name: 'Business Report by Child Item (CVR & Organic Split)',
              path: 'Seller Central Menu (☰) → Reports → Business Reports → By ASIN → "Detail Page Sales and Traffic by Child Item" → Date Range: Last 7 or 30 Days → Download (.csv)',
              freq: 'Every Monday & Thursday',
            },
            {
              name: 'Sponsored Products Search Term Report (Bleeders & Winners)',
              path: 'Campaign Manager (Ads Console) → Measurement & Reporting → Sponsored Products → Reports → Create Report → Report Type: "Search term" | Time Unit: Summary | Last 14–30 Days → Download',
              freq: 'Every Tuesday (Weekly Negative & Exact Harvest)',
            },
            {
              name: 'Sponsored Products Placement Report (Top of Search vs PDP)',
              path: 'Campaign Manager → Measurement & Reporting → Sponsored Products → Reports → Create Report → Report Type: "Placement" | Time Unit: Summary → Download',
              freq: 'Every Saturday (Bid & Placement Modifier Tuning)',
            },
          ].map((r) => (
            <div
              key={r.name}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1"
            >
              <div className="font-semibold text-slate-900 dark:text-white">{r.name}</div>
              <div className="text-slate-600 dark:text-slate-300">{r.path}</div>
              <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                Cadence: {r.freq}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Exact Column Mapping Guide for Product Master */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Database className="h-4 w-4 text-indigo-500" />
          Product Master Column Mapping Reference (`Product_Master_Local_Backup.csv` / `.xlsx`)
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          When exporting your private Product Master spreadsheet or Seller Central listings file, these columns map automatically:
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            ['SKU ID / seller-sku', 'Maps directly to your NM- / AY- SKU codes'],
            ['ASIN / asin1', 'Joins Seller Central Business Reports'],
            ['Amazon Price (₹) / price', 'Used as selling price for ACoS & Fee math'],
            ['Cost Price (₹) + GST %', 'Ex-GST COGS + 12%/18% HSN tax extraction'],
            ['Stock / quantity', 'Triggers <15 days cover ad-pause guardrail'],
            ['RTO % (Default 12%)', 'Models Easy Ship COD return cost into Break-Even'],
            ['Referral Fee %', 'Amazon.in category fee (15–17% Health/Ayurveda)'],
            ['Easy Ship Fee (₹)', 'Weight handling + closing fee (~₹75–₹95/unit)'],
          ].map(([col, desc]) => (
            <div
              key={col}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5"
            >
              <div className="font-semibold text-slate-800 dark:text-slate-200">{col}</div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function StatusPill({
  title,
  count,
  detail,
}: {
  title: string;
  count: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{title}</div>
      <div className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">{count}</div>
      <div className="text-[11px] text-slate-500">{detail}</div>
    </div>
  );
}

function DropZoneCard({
  title,
  subtitle,
  expectedCols,
  status,
  onFile,
}: {
  title: string;
  subtitle: string;
  expectedCols: string;
  status: { ok?: string; error?: string; loading?: boolean };
  onFile: (file: File | undefined) => void;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onFile(e.dataTransfer.files?.[0]);
      }}
      className={`rounded-xl border-2 border-dashed p-5 transition ${
        dragging
          ? 'border-indigo-500 bg-indigo-500/10'
          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 p-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">Expected columns:</span>{' '}
        {expectedCols}
      </div>

      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800">
        <UploadCloud className="h-4 w-4 text-indigo-500" />
        {status.loading ? 'Parsing locally...' : 'Drop CSV / XLSX here or click to browse'}
        <input
          type="file"
          accept=".csv,.tsv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>

      {status.ok && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {status.ok}
        </div>
      )}
      {status.error && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {status.error}
        </div>
      )}
    </div>
  );
}
