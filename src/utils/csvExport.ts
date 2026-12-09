import {
  BidPlacementRecommendation,
  BleederRecommendation,
  ProductMasterItem,
  WinnerRecommendation,
} from '../types/amazon';

/**
 * Neutralizes spreadsheet formula injection (OWASP CSV Injection prevention)
 * when exported CSVs are opened in Excel or Google Sheets.
 */
function sanitizeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Amazon Advertising Bulk Operations v2.0 format — Negative Keywords
 */
export function exportNegativeKeywordsBulkCsv(bleeders: BleederRecommendation[]): void {
  const headers = [
    'Product',
    'Entity',
    'Operation',
    'Campaign Name',
    'Ad Group Name',
    'Keyword Text',
    'Match Type',
    'State',
    'Reason (Audit Note)',
  ];
  const rows = bleeders.map((b) => [
    'Sponsored Products',
    'Negative Keyword',
    'Create',
    b.campaignName,
    b.adGroupName,
    b.searchTerm,
    b.matchTypeSuggested,
    'enabled',
    b.reason,
  ]);
  downloadCsv(`nutramount_bulk_negatives_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

/**
 * Amazon Advertising Bulk Operations v2.0 format — New Exact Match Targets
 */
export function exportExactWinnersBulkCsv(winners: WinnerRecommendation[]): void {
  const headers = [
    'Product',
    'Entity',
    'Operation',
    'Campaign Name',
    'Ad Group Name',
    'Keyword Text',
    'Match Type',
    'Bid',
    'State',
    'Source Campaign (Negate Exact)',
  ];
  const rows = winners.map((w) => [
    'Sponsored Products',
    'Keyword',
    'Create',
    w.suggestedExactCampaign,
    'Exact_Rank_Core',
    w.searchTerm,
    'Exact',
    w.suggestedStartingBid.toFixed(2),
    'enabled',
    w.negateInSource ? `${w.sourceCampaign} / ${w.sourceAdGroup}` : 'Keep active',
  ]);
  downloadCsv(`nutramount_bulk_exact_winners_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

/**
 * Amazon Advertising Bulk Operations v2.0 format — Bid & Placement Adjustments
 */
export function exportBidAdjustmentsBulkCsv(adjustments: BidPlacementRecommendation[]): void {
  const headers = [
    'Product',
    'Entity',
    'Operation',
    'Campaign Name',
    'Placement',
    'Current Percentage',
    'Percentage',
    'Current CPC (INR)',
    'Max Sustainable CPC (INR)',
    'Action',
  ];
  const rows = adjustments.map((a) => [
    'Sponsored Products',
    'Bidding Adjustment',
    'Update',
    a.campaignName,
    a.placement,
    a.currentModifierPct,
    a.recommendedModifierPct,
    a.currentCpc.toFixed(2),
    a.maxSustainableCpc.toFixed(2),
    a.action,
  ]);
  downloadCsv(`nutramount_bulk_bid_adjustments_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

const STARTER_NEGATIVE_PHRASES = [
  'cure',
  'permanently',
  'without insulin',
  'free sample',
  'wholesale',
  'diy',
  'homemade',
  'raw powder 1kg',
];

/**
 * Generates a Day-1 Staged Zero-Waste Starter Campaign Bulk Operations CSV
 * (Auto Low-Bid Close/Substitutes + Long-Tail Phrase Core + Starter Negatives)
 * for all active Pilot SKUs.
 */
export function exportStarterLaunchBulkCsv(pilotSkus: ProductMasterItem[]): void {
  const headers = [
    'Product',
    'Entity',
    'Operation',
    'Campaign ID',
    'Ad Group ID',
    'Campaign Name',
    'Ad Group Name',
    'Start Date',
    'Targeting Type',
    'State',
    'Daily Budget',
    'SKU',
    'ASIN',
    'Ad Group Default Bid',
    'Bid',
    'Keyword Text',
    'Match Type',
    'Bidding Strategy',
  ];

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rows: (string | number | boolean)[][] = [];

  for (const sku of pilotSkus) {
    const brandPrefix = sku.brand === 'Aryayog' ? 'AY' : 'NM';
    const shortCode = sku.skuId.split('-')[2] || sku.skuId.slice(-6);
    const autoCampaign = `SP_${brandPrefix}_${shortCode}_AUTO_LOW`;
    const autoAdGroup = 'Auto_Close_Sub_Only';
    const phraseCampaign = `SP_${brandPrefix}_${shortCode}_PHRASE_CORE`;
    const phraseAdGroup = 'Phrase_High_Intent';

    // 1. Low-Bid Auto Discovery Campaign (₹150/day, Dynamic Down Only)
    rows.push([
      'Sponsored Products',
      'Campaign',
      'Create',
      autoCampaign,
      '',
      autoCampaign,
      '',
      today,
      'Auto',
      'enabled',
      150,
      '',
      '',
      '',
      '',
      '',
      '',
      'Dynamic bids - down only',
    ]);
    rows.push([
      'Sponsored Products',
      'Ad Group',
      'Create',
      autoCampaign,
      autoAdGroup,
      autoCampaign,
      autoAdGroup,
      '',
      '',
      'enabled',
      '',
      '',
      '',
      8.0,
      '',
      '',
      '',
      '',
    ]);
    rows.push([
      'Sponsored Products',
      'Product Ad',
      'Create',
      autoCampaign,
      autoAdGroup,
      autoCampaign,
      autoAdGroup,
      '',
      '',
      'enabled',
      '',
      sku.skuId,
      sku.asin,
      '',
      '',
      '',
      '',
      '',
    ]);

    for (const neg of STARTER_NEGATIVE_PHRASES) {
      rows.push([
        'Sponsored Products',
        'Campaign Negative Keyword',
        'Create',
        autoCampaign,
        '',
        autoCampaign,
        '',
        '',
        '',
        'enabled',
        '',
        '',
        '',
        '',
        '',
        neg,
        'Negative Phrase',
        '',
      ]);
    }

    // 2. Long-Tail Phrase Core Campaign (₹150/day, Dynamic Down Only)
    rows.push([
      'Sponsored Products',
      'Campaign',
      'Create',
      phraseCampaign,
      '',
      phraseCampaign,
      '',
      today,
      'Manual',
      'enabled',
      150,
      '',
      '',
      '',
      '',
      '',
      '',
      'Dynamic bids - down only',
    ]);
    rows.push([
      'Sponsored Products',
      'Ad Group',
      'Create',
      phraseCampaign,
      phraseAdGroup,
      phraseCampaign,
      phraseAdGroup,
      '',
      '',
      'enabled',
      '',
      '',
      '',
      10.0,
      '',
      '',
      '',
      '',
    ]);
    rows.push([
      'Sponsored Products',
      'Product Ad',
      'Create',
      phraseCampaign,
      phraseAdGroup,
      phraseCampaign,
      phraseAdGroup,
      '',
      '',
      'enabled',
      '',
      sku.skuId,
      sku.asin,
      '',
      '',
      '',
      '',
      '',
    ]);

    const cleanName = sku.productName.replace(/\(Demo\)/gi, '').trim().toLowerCase();
    const cleanPack = sku.packSize.replace(/\./g, '').trim().toLowerCase();
    const starterPhrases = [
      `${cleanName}`,
      `${cleanName} ${cleanPack}`,
      `${sku.brand.toLowerCase()} ${cleanName}`,
    ];

    for (const kw of starterPhrases) {
      rows.push([
        'Sponsored Products',
        'Keyword',
        'Create',
        phraseCampaign,
        phraseAdGroup,
        phraseCampaign,
        phraseAdGroup,
        '',
        '',
        'enabled',
        '',
        '',
        '',
        '',
        10.0,
        kw,
        'Phrase',
        '',
      ]);
    }
  }

  downloadCsv(
    `nutramount_day1_starter_campaigns_${new Date().toISOString().slice(0, 10)}.csv`,
    headers,
    rows
  );
}
