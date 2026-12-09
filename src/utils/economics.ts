import { OptimizationRuleConfig, ProductMasterItem, UnitEconomicsResult } from '../types/amazon';

export const DEFAULT_RULE_CONFIG: OptimizationRuleConfig = {
  bleederClickThreshold: 8, // Ultra-Strict Capital Preservation
  bleederAcosMultiplier: 1.0, // > 1.0x Break-Even ACoS
  winnerMinOrders: 2,
  winnerMinCvrPct: 12,
  winnerTargetAcosMultiplier: 0.7, // <= 0.7x Break-Even ACoS
  listingAlertMinCtrPct: 0.6,
  listingAlertMaxUnitSessionPct: 8.0,
  minInventoryDaysAlert: 15,
  defaultDailyBudgetInr: 400,
  cogsIncludesGst: false, // Product Master Cost Price is ex-GST by default
};

export function calculateUnitEconomics(
  item: ProductMasterItem,
  config: OptimizationRuleConfig = DEFAULT_RULE_CONFIG
): UnitEconomicsResult {
  const sellingPriceIncGst = item.amazonPrice ?? item.d2cPrice ?? item.mrp ?? 0;
  if (sellingPriceIncGst <= 0 || item.costPrice <= 0) {
    return {
      sellingPriceIncGst,
      gstAmountInr: 0,
      netRevenueExGst: 0,
      cogsInr: item.costPrice,
      referralFeeInr: 0,
      easyShipAndClosingInr: item.easyShipFeeInr,
      gstOnAmazonFeesInr: 0,
      rtoAllowanceInr: 0,
      totalLandedAndFeeCostInr: 0,
      netContributionInr: 0,
      netContributionPct: 0,
      targetAcosPct: 0,
      maxCpcAtCurrentCvr: () => 0,
    };
  }

  const gstRate = (item.gstPct || 18) / 100;
  const netRevenueExGst = sellingPriceIncGst / (1 + gstRate);
  const gstAmountInr = sellingPriceIncGst - netRevenueExGst;

  const cogsInr = config.cogsIncludesGst
    ? item.costPrice / (1 + gstRate)
    : item.costPrice;

  // Amazon.in calculates referral fee on total selling price (incl. GST)
  const referralFeeInr = sellingPriceIncGst * ((item.referralFeePct || 16) / 100);
  const easyShipAndClosingInr = item.easyShipFeeInr || 75;
  // 18% GST applies to Amazon seller service fees (after ITC, net cash burden depends on GST credit,
  // conservatively we model 18% GST on fees only if uncredited, or show transparent fee+RTO)
  const gstOnAmazonFeesInr = (referralFeeInr + easyShipAndClosingInr) * 0.18;

  // Easy Ship RTO / Return allowance:
  // If R% of orders return/RTO, we lose forward + reverse shipping (~1.6x Easy Ship fee) + minor pack/restock loss
  const rtoRate = (item.rtoReturnPct ?? 12) / 100;
  const rtoAllowanceInr = rtoRate * (easyShipAndClosingInr * 1.65 + cogsInr * 0.1);

  const totalLandedAndFeeCostInr =
    cogsInr + referralFeeInr + easyShipAndClosingInr + rtoAllowanceInr;

  // Net Contribution before Ads (on ex-GST revenue)
  const netContributionInr = netRevenueExGst - totalLandedAndFeeCostInr;

  // True Break-Even ACoS % (relative to Amazon GST-inclusive Ad Sales reported in Seller Central!)
  // Because Seller Central ACoS = Ad Spend / Ad Sales (GST-inclusive)
  const rawBreakEvenAcosPct =
    sellingPriceIncGst > 0 ? (netContributionInr / sellingPriceIncGst) * 100 : 0;
  const netContributionPct = Math.max(0, Number(rawBreakEvenAcosPct.toFixed(1)));
  const targetAcosPct = Number(
    (netContributionPct * config.winnerTargetAcosMultiplier).toFixed(1)
  );

  const maxCpcAtCurrentCvr = (cvrPct: number): number => {
    if (cvrPct <= 0 || targetAcosPct <= 0) return 0;
    // Max CPC = Selling Price * Target ACoS * CVR
    return Number(
      (sellingPriceIncGst * (targetAcosPct / 100) * (cvrPct / 100)).toFixed(2)
    );
  };

  return {
    sellingPriceIncGst: Number(sellingPriceIncGst.toFixed(2)),
    gstAmountInr: Number(gstAmountInr.toFixed(2)),
    netRevenueExGst: Number(netRevenueExGst.toFixed(2)),
    cogsInr: Number(cogsInr.toFixed(2)),
    referralFeeInr: Number(referralFeeInr.toFixed(2)),
    easyShipAndClosingInr: Number(easyShipAndClosingInr.toFixed(2)),
    gstOnAmazonFeesInr: Number(gstOnAmazonFeesInr.toFixed(2)),
    rtoAllowanceInr: Number(rtoAllowanceInr.toFixed(2)),
    totalLandedAndFeeCostInr: Number(totalLandedAndFeeCostInr.toFixed(2)),
    netContributionInr: Number(netContributionInr.toFixed(2)),
    netContributionPct,
    targetAcosPct,
    maxCpcAtCurrentCvr,
  };
}

export function getDaysOfCover(item: ProductMasterItem): number {
  if (item.avgDailyUnits <= 0) return item.stockUnits > 0 ? 99 : 0;
  return Math.round(item.stockUnits / item.avgDailyUnits);
}

export function formatInr(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}
