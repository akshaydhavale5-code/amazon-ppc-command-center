export type BrandName = 'Nutramount' | 'Aryayog';

export type LifecycleStage = 'Re-Launch' | 'Rank' | 'Scale' | 'Profit';

export type FulfillmentMode = 'Easy Ship' | 'FBA';

export interface ProductMasterItem {
  sno: number;
  skuId: string;
  asin: string;
  productName: string;
  brand: BrandName;
  productType: string;
  form: string;
  packSize: string;
  modelName: string;
  barcode: string;
  mrp: number;
  costPrice: number; // COGS (ex-GST by default)
  gstPct: number; // e.g., 12, 18, 5
  hsnCode: string;
  d2cPrice: number | null;
  amazonPrice: number | null;
  flipkartPrice: number | null;
  // Amazon Operational & Economics Fields (editable per SKU)
  stockUnits: number;
  avgDailyUnits: number;
  referralFeePct: number; // Amazon.in referral fee %
  easyShipFeeInr: number; // Weight handling + closing fee
  rtoReturnPct: number; // Easy Ship RTO + customer return %
  lifecycleStage: LifecycleStage;
  fulfillmentMode: FulfillmentMode;
  dailyBudgetInr: number;
  reviewsCount: number;
  rating: number;
  organicRankPage1: boolean;
  buyBoxActive: boolean;
  hasAPlusContent: boolean;
  hasBrandStory: boolean;
  hasLabReportImage: boolean;
  couponOrSnSActive: boolean;
}

export interface UnitEconomicsResult {
  sellingPriceIncGst: number;
  gstAmountInr: number;
  netRevenueExGst: number;
  cogsInr: number;
  referralFeeInr: number;
  easyShipAndClosingInr: number;
  gstOnAmazonFeesInr: number;
  rtoAllowanceInr: number;
  totalLandedAndFeeCostInr: number;
  netContributionInr: number;
  netContributionPct: number; // True Break-Even ACoS % (on GST-inc price)
  targetAcosPct: number; // e.g. 0.7x Break-Even under Ultra-Strict mode
  maxCpcAtCurrentCvr: (cvrPct: number) => number;
}

export interface SearchTermRow {
  id: string;
  skuId: string;
  campaignName: string;
  adGroupName: string;
  targetingType: 'Auto' | 'Manual Exact' | 'Manual Phrase' | 'Manual Broad' | 'ASIN Target' | 'Brand Defense';
  matchType: string;
  customerSearchTerm: string;
  impressions: number;
  clicks: number;
  ctr: number; // %
  cpc: number; // INR
  spend: number; // INR
  orders: number;
  units: number;
  sales: number; // INR
  acos: number; // %
  roas: number;
  cvr: number; // %
}

export interface PlacementRow {
  id: string;
  skuId: string;
  campaignName: string;
  campaignType: 'Sponsored Products' | 'Sponsored Brands' | 'Sponsored Display';
  placement: 'Top of Search (first page)' | 'Product Pages' | 'Rest of Search';
  bidAdjustmentPct: number;
  impressions: number;
  clicks: number;
  spend: number;
  orders: number;
  sales: number;
  cpc: number;
  acos: number;
  cvr: number;
}

export interface BusinessReportRow {
  id: string;
  skuId: string;
  childAsin: string;
  title: string;
  sessions: number;
  pageViews: number;
  buyBoxPct: number;
  unitsOrdered: number;
  unitSessionPct: number; // Click-to-Order / Conversion rate %
  orderedProductSales: number; // Total sales (Ad + Organic)
  adSales: number;
  adSpend: number;
}

export interface OptimizationRuleConfig {
  bleederClickThreshold: number; // Ultra-Strict default: 8
  bleederAcosMultiplier: number; // Ultra-Strict default: 1.0x Break-Even
  winnerMinOrders: number; // Default: 2
  winnerMinCvrPct: number; // Default: 12%
  winnerTargetAcosMultiplier: number; // Ultra-Strict default: 0.7x Break-Even
  listingAlertMinCtrPct: number; // Default: 0.6%
  listingAlertMaxUnitSessionPct: number; // Default: 8.0%
  minInventoryDaysAlert: number; // Default: 15 days
  defaultDailyBudgetInr: number; // Default: 400
  cogsIncludesGst: boolean; // Default: false (COGS is ex-GST)
}

export interface BleederRecommendation {
  id: string;
  skuId: string;
  productName: string;
  campaignName: string;
  adGroupName: string;
  searchTerm: string;
  matchTypeSuggested: 'Negative Exact' | 'Negative Phrase';
  clicks: number;
  spend: number;
  orders: number;
  acos: number;
  breakEvenAcos: number;
  reason: string;
  severity: 'Critical' | 'High' | 'Compliance';
  estMonthlySavingsInr: number;
}

export interface WinnerRecommendation {
  id: string;
  skuId: string;
  productName: string;
  sourceCampaign: string;
  sourceAdGroup: string;
  searchTerm: string;
  orders: number;
  clicks: number;
  cvr: number;
  cpc: number;
  acos: number;
  targetAcos: number;
  suggestedExactCampaign: string;
  suggestedStartingBid: number;
  negateInSource: boolean;
}

export interface BidPlacementRecommendation {
  id: string;
  skuId: string;
  productName: string;
  campaignName: string;
  placement: string;
  currentModifierPct: number;
  recommendedModifierPct: number;
  currentCpc: number;
  maxSustainableCpc: number;
  acos: number;
  breakEvenAcos: number;
  cvr: number;
  action: 'Increase Modifier' | 'Decrease Modifier' | 'Trim Bid' | 'Push Top-of-Search';
  rationale: string;
}

export interface ListingAlertRecommendation {
  id: string;
  skuId: string;
  productName: string;
  ctr: number;
  unitSessionPct: number;
  buyBoxPct: number;
  reviewsCount: number;
  rating: number;
  adSpend: number;
  primaryBottleneck: string;
  checklistFixes: string[];
}

export interface SkuListingAuditBlueprint {
  skuId: string;
  currentTitleIssues: string[];
  optimizedTitle: string;
  compliantBullets: string[];
  backendSearchTerms249Bytes: string;
  imageStackPlan: { slot: number; label: string; purpose: string }[];
  aplusModules: string[];
  cvrLevers: { lever: string; impact: string; status: 'Ready' | 'Missing' | 'Priority Fix' }[];
}
