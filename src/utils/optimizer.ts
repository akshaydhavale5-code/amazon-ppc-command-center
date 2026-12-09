import {
  BidPlacementRecommendation,
  BleederRecommendation,
  BusinessReportRow,
  ListingAlertRecommendation,
  OptimizationRuleConfig,
  PlacementRow,
  ProductMasterItem,
  SearchTermRow,
  WinnerRecommendation,
} from '../types/amazon';
import { calculateUnitEconomics } from './economics';

const RESTRICTED_MEDICAL_TERMS = [
  'cure',
  'permanently',
  'without insulin',
  'pregnancy test',
  'cancer',
  'tumor',
  'erectile dysfunction',
  'steroid',
  'viagra',
  'medicine',
  'tablet for abortion',
];

export interface OptimizationBundle {
  bleeders: BleederRecommendation[];
  winners: WinnerRecommendation[];
  bidAdjustments: BidPlacementRecommendation[];
  listingAlerts: ListingAlertRecommendation[];
  totalBleederSpend: number;
  estMonthlySavings: number;
}

export function runOptimizationEngine(
  pilotSkus: ProductMasterItem[],
  searchTerms: SearchTermRow[],
  placements: PlacementRow[],
  businessReports: BusinessReportRow[],
  config: OptimizationRuleConfig
): OptimizationBundle {
  const skuMap = new Map<string, ProductMasterItem>();
  const econMap = new Map<string, ReturnType<typeof calculateUnitEconomics>>();

  for (const sku of pilotSkus) {
    skuMap.set(sku.skuId, sku);
    econMap.set(sku.skuId, calculateUnitEconomics(sku, config));
  }

  const bleeders: BleederRecommendation[] = [];
  const winners: WinnerRecommendation[] = [];
  const bidAdjustments: BidPlacementRecommendation[] = [];
  const listingAlerts: ListingAlertRecommendation[] = [];

  // 1. Analyze Search Terms for Bleeders & Winners
  for (const row of searchTerms) {
    const sku = skuMap.get(row.skuId);
    const econ = econMap.get(row.skuId);
    if (!sku || !econ) continue;

    const termLower = row.customerSearchTerm.toLowerCase();
    const restrictedHit = RESTRICTED_MEDICAL_TERMS.find((w) => termLower.includes(w));
    const maxAllowedAcos = econ.netContributionPct * config.bleederAcosMultiplier;

    const isZeroOrderBleeder =
      row.orders === 0 && row.clicks >= config.bleederClickThreshold;
    const isHighAcosBleeder = row.orders > 0 && row.acos > maxAllowedAcos;

    if (restrictedHit || isZeroOrderBleeder || isHighAcosBleeder) {
      let reason = '';
      let severity: BleederRecommendation['severity'] = 'High';
      let matchTypeSuggested: BleederRecommendation['matchTypeSuggested'] = 'Negative Exact';

      if (restrictedHit) {
        severity = 'Compliance';
        matchTypeSuggested = 'Negative Phrase';
        reason = `Restricted/disease-claim query ("${restrictedHit}") — high ASIN/ad policy risk & poor intent`;
      } else if (isZeroOrderBleeder) {
        severity = 'Critical';
        matchTypeSuggested = row.targetingType === 'Auto' || row.targetingType === 'Manual Broad'
          ? 'Negative Phrase'
          : 'Negative Exact';
        reason = `${row.clicks} clicks with 0 orders (Ultra-Strict threshold ≥${config.bleederClickThreshold} clicks)`;
      } else {
        severity = 'High';
        reason = `ACoS ${row.acos.toFixed(1)}% exceeds Break-Even ${econ.netContributionPct.toFixed(1)}%`;
      }

      bleeders.push({
        id: `bleed-${row.id}`,
        skuId: sku.skuId,
        productName: `${sku.productName} (${sku.packSize})`,
        campaignName: row.campaignName,
        adGroupName: row.adGroupName,
        searchTerm: row.customerSearchTerm,
        matchTypeSuggested,
        clicks: row.clicks,
        spend: row.spend,
        orders: row.orders,
        acos: row.acos,
        breakEvenAcos: econ.netContributionPct,
        reason,
        severity,
        estMonthlySavingsInr: Math.round(row.spend * 4.3), // Weekly -> monthly run-rate
      });
    }

    // 2. Winners to Harvest into Exact Rank Campaigns
    const isDiscoverySource =
      row.targetingType === 'Auto' ||
      row.targetingType === 'Manual Broad' ||
      row.targetingType === 'Manual Phrase';

    if (
      isDiscoverySource &&
      row.orders >= config.winnerMinOrders &&
      row.cvr >= config.winnerMinCvrPct &&
      row.acos <= econ.targetAcosPct
    ) {
      const maxCpc = econ.maxCpcAtCurrentCvr(row.cvr);
      const suggestedStartingBid = Number(
        Math.min(Math.max(row.cpc * 1.1, 8), maxCpc > 0 ? maxCpc : row.cpc * 1.1).toFixed(2)
      );

      const shortCode = sku.skuId.split('-')[2] || sku.skuId;
      winners.push({
        id: `win-${row.id}`,
        skuId: sku.skuId,
        productName: `${sku.productName} (${sku.packSize})`,
        sourceCampaign: row.campaignName,
        sourceAdGroup: row.adGroupName,
        searchTerm: row.customerSearchTerm,
        orders: row.orders,
        clicks: row.clicks,
        cvr: row.cvr,
        cpc: row.cpc,
        acos: row.acos,
        targetAcos: econ.targetAcosPct,
        suggestedExactCampaign: `SP_NM_${shortCode}_MANUAL_EXACT`,
        suggestedStartingBid,
        negateInSource: true,
      });
    }
  }

  // 3. Analyze Placement & Bid Adjustments
  for (const pl of placements) {
    const sku = skuMap.get(pl.skuId);
    const econ = econMap.get(pl.skuId);
    if (!sku || !econ) continue;

    const maxCpc = econ.maxCpcAtCurrentCvr(pl.cvr);
    const isTopOfSearch = pl.placement.includes('Top of Search');

    if (pl.acos > econ.netContributionPct || (maxCpc > 0 && pl.cpc > maxCpc * 1.15)) {
      const recommendedModifierPct = Math.max(0, pl.bidAdjustmentPct - 15);
      bidAdjustments.push({
        id: `bid-${pl.id}`,
        skuId: sku.skuId,
        productName: `${sku.productName} (${sku.packSize})`,
        campaignName: pl.campaignName,
        placement: pl.placement,
        currentModifierPct: pl.bidAdjustmentPct,
        recommendedModifierPct,
        currentCpc: pl.cpc,
        maxSustainableCpc: maxCpc,
        acos: pl.acos,
        breakEvenAcos: econ.netContributionPct,
        cvr: pl.cvr,
        action: pl.bidAdjustmentPct > 0 ? 'Decrease Modifier' : 'Trim Bid',
        rationale: `ACoS ${pl.acos.toFixed(1)}% > Break-Even ${econ.netContributionPct.toFixed(
          1
        )}% & CPC ₹${pl.cpc.toFixed(1)} > Max Sustainable ₹${maxCpc.toFixed(1)}`,
      });
    } else if (
      isTopOfSearch &&
      pl.acos > 0 &&
      pl.acos <= econ.targetAcosPct &&
      pl.cvr >= config.winnerMinCvrPct
    ) {
      const recommendedModifierPct = Math.min(75, pl.bidAdjustmentPct + 20);
      bidAdjustments.push({
        id: `bid-${pl.id}`,
        skuId: sku.skuId,
        productName: `${sku.productName} (${sku.packSize})`,
        campaignName: pl.campaignName,
        placement: pl.placement,
        currentModifierPct: pl.bidAdjustmentPct,
        recommendedModifierPct,
        currentCpc: pl.cpc,
        maxSustainableCpc: maxCpc,
        acos: pl.acos,
        breakEvenAcos: econ.netContributionPct,
        cvr: pl.cvr,
        action: 'Push Top-of-Search',
        rationale: `Strong Top-of-Search CVR (${pl.cvr.toFixed(1)}%) & ACoS (${pl.acos.toFixed(
          1
        )}%) well below Target ${econ.targetAcosPct.toFixed(1)}% — capture Page 1 organic rank velocity`,
      });
    }
  }

  // 4. Conversion / Listing Alerts (High CTR >0.6% + Low Unit Session % <8%)
  for (const br of businessReports) {
    const sku = skuMap.get(br.skuId);
    if (!sku) continue;

    const skuSearchRows = searchTerms.filter((st) => st.skuId === br.skuId);
    const totalImp = skuSearchRows.reduce((acc, r) => acc + r.impressions, 0);
    const totalClicks = skuSearchRows.reduce((acc, r) => acc + r.clicks, 0);
    const blendedCtr = totalImp > 0 ? (totalClicks / totalImp) * 100 : 0.75;

    if (
      blendedCtr >= config.listingAlertMinCtrPct &&
      br.unitSessionPct < config.listingAlertMaxUnitSessionPct
    ) {
      const fixes: string[] = [];
      let primaryBottleneck = 'Landing Page Trust & Offer Gap';

      if (!sku.hasAPlusContent) {
        fixes.push('Publish A+ Content with ingredient comparison table & trust badges');
      }
      if (!sku.hasLabReportImage) {
        fixes.push('Upload NABL / heavy-metal-free Certificate of Analysis in Gallery Slot 2–4');
      }
      if (sku.reviewsCount < 20 || sku.rating < 4.1) {
        fixes.push(
          `Review moat weak (${sku.reviewsCount} reviews, ${sku.rating.toFixed(
            1
          )}★) — trigger Amazon Request-a-Review & Vine`
        );
        primaryBottleneck = 'Social Proof & Review Rating Bottleneck';
      }
      if (!sku.couponOrSnSActive) {
        fixes.push('Activate 5% green Clip Coupon + Subscribe & Save discount to improve SERP-to-Cart');
      }
      if (sku.stockUnits / Math.max(sku.avgDailyUnits, 1) < config.minInventoryDaysAlert) {
        fixes.push('LOW STOCK ALERT: Pause aggressive Exact bids until Easy Ship inventory >15 days');
        primaryBottleneck = 'Low Inventory + Low CVR Double Risk';
      }
      if (fixes.length === 0) {
        fixes.push('Align Title first 80 chars & Image 2 with exact dosage/ratio sought in Search Terms');
      }

      listingAlerts.push({
        id: `list-${br.id}`,
        skuId: sku.skuId,
        productName: `${sku.productName} (${sku.packSize})`,
        ctr: Number(blendedCtr.toFixed(2)),
        unitSessionPct: br.unitSessionPct,
        buyBoxPct: br.buyBoxPct,
        reviewsCount: sku.reviewsCount,
        rating: sku.rating,
        adSpend: br.adSpend,
        primaryBottleneck,
        checklistFixes: fixes,
      });
    }
  }

  const totalBleederSpend = bleeders.reduce((sum, b) => sum + b.spend, 0);
  const estMonthlySavings = bleeders.reduce((sum, b) => sum + b.estMonthlySavingsInr, 0);

  return {
    bleeders,
    winners,
    bidAdjustments,
    listingAlerts,
    totalBleederSpend,
    estMonthlySavings,
  };
}
