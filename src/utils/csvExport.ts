import {
  BidPlacementRecommendation,
  BleederRecommendation,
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
