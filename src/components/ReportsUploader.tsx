import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import {
  BusinessReportRow,
  PlacementRow,
  ProductMasterItem,
  SearchTermRow,
} from '../types/amazon';
import {
  parseBusinessReportRows,
  parsePlacementReportRows,
  parseProductMasterRows,
  parseSearchTermReportRows,
  readSpreadsheetRows,
} from '../utils/parsers';

interface ReportsUploaderProps {
  productMaster: ProductMasterItem[];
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
          Restore Sample Nutramount Data
        </button>
      </div>

      {/* Current Active Dataset Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatusPill
          title="Product Master Catalog"
          count={`${productMaster.length} SKUs`}
          detail="Nutramount + Aryayog pre-loaded"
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
          title="1. Product Master (Nutramount + Aryayog)"
          subtitle="Upload updated .xlsx / .csv with ASINs, Stock Units & RTO % to refresh Break-Even ACoS across all 134 SKUs."
          expectedCols="SKU ID, ASIN, Brand, Product Name, MRP (₹), Cost Price (₹), GST %, Amazon Price (₹), Stock, RTO %"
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

      {/* Exact Column Mapping Guide for Product Master */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Database className="h-4 w-4 text-indigo-500" />
          Product Master Column Mapping Reference (`Product Master (Nutramount + Aryayog).xlsx`)
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Your 134-SKU Product Master is already pre-loaded! To enrich it with live Amazon operational fields when you export from Excel, add or map these columns:
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            ['SKU ID (Required)', 'Maps directly to your NM- / AY- SKU codes'],
            ['ASIN (Recommended)', 'Needed to join Seller Central Business Reports'],
            ['Amazon Price (₹)', 'Used as selling price for ACoS & Fee math'],
            ['Cost Price (₹) + GST %', 'Ex-GST COGS + 12%/18% HSN tax extraction'],
            ['Stock / Inventory', 'Triggers <15 days cover ad-pause guardrail'],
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
