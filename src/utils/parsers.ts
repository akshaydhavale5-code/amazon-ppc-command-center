import * as XLSX from 'xlsx';
import {
  BusinessReportRow,
  PlacementRow,
  ProductMasterItem,
  SearchTermRow,
} from '../types/amazon';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB safety limit
const ALLOWED_EXTENSIONS = ['.csv', '.tsv', '.xlsx', '.xls'];

export function validateUploadFile(file: File): void {
  const lower = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    throw new Error(
      `Unsupported file type "${file.name}". Please upload CSV, TSV, XLSX, or XLS.`
    );
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File "${file.name}" exceeds 25 MB local processing limit.`);
  }
}

export async function readSpreadsheetRows(
  file: File
): Promise<Record<string, unknown>[]> {
  validateUploadFile(file);
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellFormula: false, // Security: never evaluate Excel formulas
    cellHTML: false,
  });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Spreadsheet contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });
  return rows;
}

function normKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function pickField(row: Record<string, unknown>, candidates: string[]): unknown {
  const normalizedEntries = Object.entries(row).map(([k, v]) => [normKey(k), v] as const);
  for (const cand of candidates) {
    const target = normKey(cand);
    const exact = normalizedEntries.find(([k]) => k === target);
    if (exact && exact[1] !== '') return exact[1];
  }
  for (const cand of candidates) {
    const target = normKey(cand);
    const partial = normalizedEntries.find(([k]) => k.includes(target));
    if (partial && partial[1] !== '') return partial[1];
  }
  return '';
}

function parseNum(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val !== 'string') return 0;
  const cleaned = val.replace(/[₹$,%\s,]/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseStr(val: unknown): string {
  return String(val ?? '').trim();
}

function inferSkuFromText(
  rawSku: string,
  campaignName: string,
  existingMaster: ProductMasterItem[]
): string {
  if (rawSku) {
    const matched = existingMaster.find(
      (m) =>
        m.skuId.toLowerCase() === rawSku.toLowerCase() ||
        m.asin.toLowerCase() === rawSku.toLowerCase()
    );
    if (matched) return matched.skuId;
    return rawSku;
  }
  const upperCamp = campaignName.toUpperCase();
  for (const item of existingMaster) {
    const code = item.skuId.split('-')[2];
    if (code && upperCamp.includes(code)) return item.skuId;
  }
  return existingMaster[0]?.skuId ?? 'UNKNOWN-SKU';
}

export function parseProductMasterRows(
  rows: Record<string, unknown>[],
  existingMaster: ProductMasterItem[]
): ProductMasterItem[] {
  const existingMap = new Map(existingMaster.map((m) => [m.skuId.toLowerCase(), m]));
  const parsed: ProductMasterItem[] = [];

  rows.forEach((row, index) => {
    const skuId = parseStr(
      pickField(row, ['SKU ID', 'SKU', 'Seller SKU', 'seller-sku', 'Merchant SKU'])
    );
    const productName = parseStr(
      pickField(row, ['Product Name', 'Title', 'Item Name', 'item-name'])
    );
    if (!skuId && !productName) return;

    const prev = existingMap.get(skuId.toLowerCase());
    if (!skuId) return;
    const resolvedName = productName || prev?.productName || skuId;
    const brandRaw = parseStr(pickField(row, ['Brand'])) || prev?.brand || 'Nutramount';
    const brand = brandRaw.toLowerCase().includes('arya') ? 'Aryayog' : 'Nutramount';

    const mrp = parseNum(pickField(row, ['MRP (₹)', 'MRP'])) || prev?.mrp || 0;
    const costPrice =
      parseNum(pickField(row, ['Cost Price (₹)', 'COGS', 'Landing Cost', 'Cost Price'])) ||
      prev?.costPrice ||
      0;
    const amazonPriceRaw = parseNum(
      pickField(row, ['Amazon Price (₹)', 'Amazon Price', 'Selling Price', 'price'])
    );
    const d2cPriceRaw = parseNum(pickField(row, ['D2C Price (₹)', 'D2C Price']));
    const gstRaw = parseNum(pickField(row, ['GST %', 'GST'])) || prev?.gstPct || 18;
    const gstPct = gstRaw > 0 && gstRaw < 1 ? Math.round(gstRaw * 100) : gstRaw;

    const stockUnits =
      parseNum(pickField(row, ['Stock', 'Inventory', 'Available Quantity', 'quantity'])) ||
      prev?.stockUnits ||
      60;
    const rtoReturnPct =
      parseNum(pickField(row, ['RTO %', 'Return Rate', 'RTO'])) ||
      prev?.rtoReturnPct ||
      12;

    parsed.push({
      sno: parseNum(pickField(row, ['Sno', 'S.No'])) || prev?.sno || index + 1,
      skuId,
      asin:
        parseStr(pickField(row, ['ASIN', 'asin1', 'Child ASIN'])) ||
        prev?.asin ||
        `PENDING-${skuId.slice(-6)}`,
      productName: resolvedName,
      brand,
      productType: parseStr(pickField(row, ['Product Type', 'Category'])) || prev?.productType || 'Nutraceutical',
      form: parseStr(pickField(row, ['Form'])) || prev?.form || 'Capsule',
      packSize: parseStr(pickField(row, ['Pack Size', 'Size'])) || prev?.packSize || '',
      modelName: parseStr(pickField(row, ['Model Name'])) || prev?.modelName || productName,
      barcode: parseStr(pickField(row, ['Barcode', 'EAN', 'UPC'])) || prev?.barcode || '',
      mrp,
      costPrice,
      gstPct,
      hsnCode: parseStr(pickField(row, ['HSN Code', 'HSN'])) || prev?.hsnCode || '21069099',
      d2cPrice: amazonPriceRaw || d2cPriceRaw ? d2cPriceRaw || prev?.d2cPrice || null : prev?.d2cPrice ?? null,
      amazonPrice: amazonPriceRaw > 0 ? amazonPriceRaw : prev?.amazonPrice ?? null,
      flipkartPrice: prev?.flipkartPrice ?? null,
      stockUnits,
      avgDailyUnits: prev?.avgDailyUnits ?? 2,
      referralFeePct: prev?.referralFeePct ?? 16,
      easyShipFeeInr: prev?.easyShipFeeInr ?? 75,
      rtoReturnPct,
      lifecycleStage: prev?.lifecycleStage ?? 'Re-Launch',
      fulfillmentMode: prev?.fulfillmentMode ?? 'Easy Ship',
      dailyBudgetInr: prev?.dailyBudgetInr ?? 400,
      reviewsCount: prev?.reviewsCount ?? 0,
      rating: prev?.rating ?? 0,
      organicRankPage1: prev?.organicRankPage1 ?? false,
      buyBoxActive: Boolean(amazonPriceRaw > 0 || prev?.amazonPrice),
      hasAPlusContent: prev?.hasAPlusContent ?? false,
      hasBrandStory: prev?.hasBrandStory ?? false,
      hasLabReportImage: prev?.hasLabReportImage ?? false,
      couponOrSnSActive: prev?.couponOrSnSActive ?? false,
    });
  });

  if (parsed.length === 0) {
    throw new Error(
      'No valid Product Master rows found. Ensure columns include "SKU ID" and "Product Name".'
    );
  }
  return parsed;
}

export function parseSearchTermReportRows(
  rows: Record<string, unknown>[],
  master: ProductMasterItem[]
): SearchTermRow[] {
  const parsed: SearchTermRow[] = [];

  rows.forEach((row, idx) => {
    const customerSearchTerm = parseStr(
      pickField(row, ['Customer Search Term', 'Search Term', 'Query'])
    );
    const campaignName = parseStr(pickField(row, ['Campaign Name', 'Campaign']));
    if (!customerSearchTerm || !campaignName) return;

    const adGroupName =
      parseStr(pickField(row, ['Ad Group Name', 'Ad Group'])) || 'Default_AdGroup';
    const matchType =
      parseStr(pickField(row, ['Match Type', 'Targeting'])) || 'AUTO';
    const rawSku = parseStr(
      pickField(row, ['SKU', 'SKU ID', 'Advertised SKU', 'ASIN', 'Advertised ASIN'])
    );
    const skuId = inferSkuFromText(rawSku, campaignName, master);

    const impressions = parseNum(pickField(row, ['Impressions']));
    const clicks = parseNum(pickField(row, ['Clicks']));
    const spend = parseNum(pickField(row, ['Spend', 'Cost']));
    const orders = parseNum(
      pickField(row, [
        '7 Day Total Orders (#)',
        '14 Day Total Orders (#)',
        'Total Orders',
        'Orders',
      ])
    );
    const units =
      parseNum(
        pickField(row, ['7 Day Total Units (#)', '14 Day Total Units (#)', 'Units'])
      ) || orders;
    const sales = parseNum(
      pickField(row, [
        '7 Day Total Sales',
        '14 Day Total Sales',
        '7 Day Total Sales (INR)',
        'Sales',
      ])
    );

    const ctr =
      parseNum(pickField(row, ['Click-Thru Rate (CTR)', 'CTR'])) ||
      (impressions > 0 ? (clicks / impressions) * 100 : 0);
    const cpc =
      parseNum(pickField(row, ['Cost Per Click (CPC)', 'CPC'])) ||
      (clicks > 0 ? spend / clicks : 0);
    const acos =
      parseNum(pickField(row, ['Total Advertising Cost of Sales (ACoS)', 'ACoS'])) ||
      (sales > 0 ? (spend / sales) * 100 : 0);
    const roas =
      parseNum(pickField(row, ['Total Return on Advertising Spend (RoAS)', 'ROAS'])) ||
      (spend > 0 ? sales / spend : 0);
    const cvr =
      parseNum(pickField(row, ['7 Day Conversion Rate', 'Conversion Rate', 'CVR'])) ||
      (clicks > 0 ? (orders / clicks) * 100 : 0);

    let targetingType: SearchTermRow['targetingType'] = 'Auto';
    const mt = matchType.toUpperCase();
    if (mt.includes('EXACT')) targetingType = 'Manual Exact';
    else if (mt.includes('PHRASE')) targetingType = 'Manual Phrase';
    else if (mt.includes('BROAD')) targetingType = 'Manual Broad';
    else if (mt.includes('ASIN') || mt.includes('PRODUCT')) targetingType = 'ASIN Target';

    parsed.push({
      id: `up-st-${idx}`,
      skuId,
      campaignName,
      adGroupName,
      targetingType,
      matchType: mt,
      customerSearchTerm,
      impressions,
      clicks,
      ctr: Number(ctr.toFixed(2)),
      cpc: Number(cpc.toFixed(2)),
      spend: Number(spend.toFixed(2)),
      orders,
      units,
      sales: Number(sales.toFixed(2)),
      acos: Number(acos.toFixed(2)),
      roas: Number(roas.toFixed(2)),
      cvr: Number(cvr.toFixed(2)),
    });
  });

  if (parsed.length === 0) {
    throw new Error(
      'No valid rows found. Expected Amazon Search Term Report columns like "Campaign Name" and "Customer Search Term".'
    );
  }
  return parsed;
}

export function parsePlacementReportRows(
  rows: Record<string, unknown>[],
  master: ProductMasterItem[]
): PlacementRow[] {
  const parsed: PlacementRow[] = [];

  rows.forEach((row, idx) => {
    const campaignName = parseStr(pickField(row, ['Campaign Name', 'Campaign']));
    const placementRaw = parseStr(pickField(row, ['Placement']));
    if (!campaignName || !placementRaw) return;

    const skuId = inferSkuFromText(
      parseStr(pickField(row, ['SKU', 'SKU ID', 'ASIN'])),
      campaignName,
      master
    );
    const impressions = parseNum(pickField(row, ['Impressions']));
    const clicks = parseNum(pickField(row, ['Clicks']));
    const spend = parseNum(pickField(row, ['Spend', 'Cost']));
    const orders = parseNum(
      pickField(row, ['7 Day Total Orders (#)', '14 Day Total Orders (#)', 'Orders'])
    );
    const sales = parseNum(
      pickField(row, ['7 Day Total Sales', '14 Day Total Sales', 'Sales'])
    );
    const bidAdjustmentPct = parseNum(
      pickField(row, ['Bid Adjustment', 'Percentage', 'Modifier'])
    );

    const placement: PlacementRow['placement'] = placementRaw
      .toLowerCase()
      .includes('top')
      ? 'Top of Search (first page)'
      : placementRaw.toLowerCase().includes('product')
      ? 'Product Pages'
      : 'Rest of Search';

    parsed.push({
      id: `up-pl-${idx}`,
      skuId,
      campaignName,
      campaignType: 'Sponsored Products',
      placement,
      bidAdjustmentPct,
      impressions,
      clicks,
      spend: Number(spend.toFixed(2)),
      orders,
      sales: Number(sales.toFixed(2)),
      cpc: clicks > 0 ? Number((spend / clicks).toFixed(2)) : 0,
      acos: sales > 0 ? Number(((spend / sales) * 100).toFixed(2)) : 0,
      cvr: clicks > 0 ? Number(((orders / clicks) * 100).toFixed(2)) : 0,
    });
  });

  if (parsed.length === 0) {
    throw new Error(
      'No valid rows found. Expected Placement Report columns like "Campaign Name" and "Placement".'
    );
  }
  return parsed;
}

export function parseBusinessReportRows(
  rows: Record<string, unknown>[],
  master: ProductMasterItem[]
): BusinessReportRow[] {
  const parsed: BusinessReportRow[] = [];

  rows.forEach((row, idx) => {
    const childAsin = parseStr(
      pickField(row, ['(Child) ASIN', 'Child ASIN', 'ASIN'])
    );
    const rawSku = parseStr(pickField(row, ['SKU', 'SKU ID']));
    const title = parseStr(pickField(row, ['Title', 'Product Name']));
    if (!childAsin && !rawSku) return;

    const matched = master.find(
      (m) =>
        (rawSku && m.skuId.toLowerCase() === rawSku.toLowerCase()) ||
        (childAsin && m.asin.toLowerCase() === childAsin.toLowerCase())
    );
    const skuId = matched?.skuId ?? (rawSku || childAsin);

    const sessions = parseNum(
      pickField(row, ['Sessions - Total', 'Sessions', 'Sessions - Total - B2B'])
    );
    const pageViews = parseNum(
      pickField(row, ['Page Views - Total', 'Page Views'])
    );
    const buyBoxPct = parseNum(
      pickField(row, ['Featured Offer (Buy Box) Percentage', 'Buy Box Percentage', 'Buy Box %'])
    ) || 98;
    const unitsOrdered = parseNum(
      pickField(row, ['Units Ordered', 'Total Order Items'])
    );
    const unitSessionPct =
      parseNum(pickField(row, ['Unit Session Percentage', 'Unit Session %'])) ||
      (sessions > 0 ? Number(((unitsOrdered / sessions) * 100).toFixed(2)) : 0);
    const orderedProductSales = parseNum(
      pickField(row, ['Ordered Product Sales', 'Sales'])
    );

    parsed.push({
      id: `up-br-${idx}`,
      skuId,
      childAsin: childAsin || matched?.asin || '',
      title: title || matched?.productName || skuId,
      sessions,
      pageViews,
      buyBoxPct,
      unitsOrdered,
      unitSessionPct,
      orderedProductSales,
      adSales: parseNum(pickField(row, ['Ad Sales'])) || 0,
      adSpend: parseNum(pickField(row, ['Ad Spend'])) || 0,
    });
  });

  if (parsed.length === 0) {
    throw new Error(
      'No valid rows found. Expected Business Report columns like "(Child) ASIN", "Sessions", and "Ordered Product Sales".'
    );
  }
  return parsed;
}
