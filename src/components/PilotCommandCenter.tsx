import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Package,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BusinessReportRow,
  LifecycleStage,
  OptimizationRuleConfig,
  ProductMasterItem,
  SearchTermRow,
} from '../types/amazon';
import { calculateUnitEconomics, formatInr, getDaysOfCover } from '../utils/economics';

interface PilotCommandCenterProps {
  pilotSkus: ProductMasterItem[];
  businessReports: BusinessReportRow[];
  searchTerms: SearchTermRow[];
  ruleConfig: OptimizationRuleConfig;
  estMonthlySavings: number;
  onUpdateSku: (skuId: string, patch: Partial<ProductMasterItem>) => void;
  onOpenListingAudit: (skuId: string) => void;
}

const LIFECYCLE_BADGE: Record<LifecycleStage, string> = {
  'Re-Launch': 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  Rank: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  Scale: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  Profit: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
};

export const PilotCommandCenter: React.FC<PilotCommandCenterProps> = ({
  pilotSkus,
  businessReports,
  searchTerms,
  ruleConfig,
  estMonthlySavings,
  onUpdateSku,
  onOpenListingAudit,
}) => {
  const [editingSkuId, setEditingSkuId] = useState<string | null>(null);
  const [relaunchChecks, setRelaunchChecks] = useState({
    clearBalance: false,
    easyShipSla: true,
    buyBoxCheck: true,
    couponsLive: false,
  });

  const reportBySku = new Map<string, BusinessReportRow>(
    businessReports.map((r) => [r.skuId, r])
  );

  // Aggregate metrics per SKU
  const skuRows = pilotSkus.map((sku) => {
    const br = reportBySku.get(sku.skuId);
    const skuTerms = searchTerms.filter((t) => t.skuId === sku.skuId);
    const adSpend = skuTerms.reduce((s, r) => s + r.spend, 0) || br?.adSpend || 0;
    const adSales = skuTerms.reduce((s, r) => s + r.sales, 0) || br?.adSales || 0;
    const totalSales = br?.orderedProductSales || adSales;
    const organicSales = Math.max(0, totalSales - adSales);
    const tacos = totalSales > 0 ? (adSpend / totalSales) * 100 : 0;
    const currentAcos = adSales > 0 ? (adSpend / adSales) * 100 : 0;
    const econ = calculateUnitEconomics(sku, ruleConfig);
    const daysOfCover = getDaysOfCover(sku);
    const unitsOrdered = br?.unitsOrdered || Math.round(totalSales / Math.max(econ.sellingPriceIncGst, 1));
    const estNetProfitAfterAds =
      unitsOrdered * econ.netContributionInr - adSpend;

    return {
      sku,
      br,
      econ,
      adSpend,
      adSales,
      organicSales,
      totalSales,
      tacos,
      currentAcos,
      daysOfCover,
      unitSessionPct: br?.unitSessionPct ?? 0,
      estNetProfitAfterAds,
    };
  });

  const totals = skuRows.reduce(
    (acc, r) => ({
      adSpend: acc.adSpend + r.adSpend,
      adSales: acc.adSales + r.adSales,
      organicSales: acc.organicSales + r.organicSales,
      totalSales: acc.totalSales + r.totalSales,
      netProfit: acc.netProfit + r.estNetProfitAfterAds,
    }),
    { adSpend: 0, adSales: 0, organicSales: 0, totalSales: 0, netProfit: 0 }
  );

  const blendedAcos = totals.adSales > 0 ? (totals.adSpend / totals.adSales) * 100 : 0;
  const blendedTacos = totals.totalSales > 0 ? (totals.adSpend / totals.totalSales) * 100 : 0;
  const blendedRoas = totals.adSpend > 0 ? totals.adSales / totals.adSpend : 0;
  const lowStockCount = skuRows.filter((r) => r.daysOfCover < ruleConfig.minInventoryDaysAlert).length;

  const chartData = skuRows.map((r) => ({
    name: r.sku.productName.replace(' Capsules', '').replace(' Tablets', '').replace(' Resin', ' Res.'),
    Organic: Math.round(r.organicSales),
    AdSales: Math.round(r.adSales),
    AdSpend: Math.round(r.adSpend),
  }));

  const editingRow = editingSkuId ? skuRows.find((r) => r.sku.skuId === editingSkuId) : null;

  return (
    <div className="space-y-6">
      {/* Dormant Account Re-Launch Guardrail Strip */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4" />
              Easy Ship Dormant Account Re-Launch Gate (Pre-Ad Checklist)
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Your account is Brand Registered & moving from dormant FBA removal to active Easy Ship. Clear these 4 gates before scaling daily budgets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'clearBalance' as const, label: '₹14K Account Balance Cleared' },
              { key: 'easyShipSla' as const, label: 'Easy Ship Pickup & Stock >15d' },
              { key: 'buyBoxCheck' as const, label: 'Buy Box Active on All 5 SKUs' },
              { key: 'couponsLive' as const, label: '5% Clip Coupons + S&S Live' },
            ].map((item) => {
              const checked = relaunchChecks[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setRelaunchChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                  }
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <KpiCard
          label="Total Sales (Pilot 5)"
          value={formatInr(totals.totalSales)}
          sub={`Organic ${totals.totalSales > 0 ? Math.round((totals.organicSales / totals.totalSales) * 100) : 0}% / Ad ${
            totals.totalSales > 0 ? Math.round((totals.adSales / totals.totalSales) * 100) : 0
          }%`}
        />
        <KpiCard
          label="Ad Spend / Ad Sales"
          value={formatInr(totals.adSpend)}
          sub={`Sales ${formatInr(totals.adSales)} • ${blendedRoas.toFixed(2)}x ROAS`}
        />
        <KpiCard
          label="Blended ACoS"
          value={`${blendedAcos.toFixed(1)}%`}
          sub="Ad Spend / Ad Sales"
          tone={blendedAcos <= 25 ? 'good' : 'warn'}
        />
        <KpiCard
          label="Blended TACoS"
          value={`${blendedTacos.toFixed(1)}%`}
          sub="Target <15% for Graduation"
          tone={blendedTacos <= 15 ? 'good' : 'warn'}
        />
        <KpiCard
          label="Net Profit (Post-RTO & Ads)"
          value={formatInr(totals.netProfit)}
          sub="After COGS, Fees, 12% RTO"
          tone={totals.netProfit >= 0 ? 'good' : 'bad'}
        />
        <KpiCard
          label="Wasted Spend Recoverable"
          value={formatInr(estMonthlySavings)}
          sub={`${lowStockCount} Low-Stock SKU Alert${lowStockCount === 1 ? '' : 's'}`}
          tone={lowStockCount > 0 ? 'warn' : 'good'}
        />
      </div>

      {/* Main Pilot Cohort Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 shadow-sm overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Pilot 5-SKU Unit Economics & Ad Performance Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Break-Even ACoS accounts for GST extraction, {pilotSkus[0]?.referralFeePct ?? 16}% referral fee, Easy Ship shipping, and 12% RTO buffer. Click Edit to tune per-SKU costs or stock.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-500" />
            Ultra-Strict Mode (Target = 0.7x Break-Even)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-semibold">SKU & Stage</th>
                <th className="px-3 py-3 font-semibold text-right">Amazon ₹ / COGS</th>
                <th className="px-3 py-3 font-semibold text-right">Stock Cover</th>
                <th className="px-3 py-3 font-semibold text-right">Break-Even / Target ACoS</th>
                <th className="px-3 py-3 font-semibold text-right">Current ACoS / TACoS</th>
                <th className="px-3 py-3 font-semibold text-right">Unit Session % (CVR)</th>
                <th className="px-3 py-3 font-semibold text-right">Organic vs Ad Split</th>
                <th className="px-3 py-3 font-semibold text-right">Net Profit</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {skuRows.map((row) => {
                const isLowStock = row.daysOfCover < ruleConfig.minInventoryDaysAlert;
                const isAcosOverBreakEven = row.currentAcos > row.econ.netContributionPct;
                const isLowCvr = row.unitSessionPct > 0 && row.unitSessionPct < ruleConfig.listingAlertMaxUnitSessionPct;
                const organicPct =
                  row.totalSales > 0 ? Math.round((row.organicSales / row.totalSales) * 100) : 0;

                return (
                  <tr
                    key={row.sku.skuId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {row.sku.productName}{' '}
                          <span className="font-normal text-slate-500">({row.sku.packSize})</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                            {row.sku.skuId}
                          </code>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              LIFECYCLE_BADGE[row.sku.lifecycleStage]
                            }`}
                          >
                            {row.sku.lifecycleStage}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {formatInr(row.econ.sellingPriceIncGst)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        COGS ₹{row.sku.costPrice.toFixed(0)} • GST {row.sku.gstPct}%
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isLowStock
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isLowStock && <AlertTriangle className="h-3.5 w-3.5" />}
                        {row.daysOfCover}d ({row.sku.stockUnits}u)
                      </div>
                      {isLowStock && (
                        <div className="text-[10px] font-medium text-rose-500">
                          &lt;15d: Pause broad ads
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.econ.netContributionPct.toFixed(1)}% BE
                      </div>
                      <div className="text-[11px] text-sky-600 dark:text-sky-400">
                        Target ≤ {row.econ.targetAcosPct.toFixed(1)}%
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div
                        className={`font-semibold ${
                          isAcosOverBreakEven
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {row.currentAcos.toFixed(1)}% ACoS
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.tacos.toFixed(1)}% TACoS
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div
                        className={`font-semibold ${
                          isLowCvr
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {row.unitSessionPct.toFixed(2)}%
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {isLowCvr ? 'Needs CVR fix' : 'Healthy CVR'}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {organicPct}% Org / {100 - organicPct}% Ad
                      </div>
                      <div className="mt-1 h-1.5 w-24 ml-auto rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${organicPct}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <div
                        className={`font-semibold ${
                          row.estNetProfitAfterAds >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatInr(row.estNetProfitAfterAds)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ₹{row.econ.netContributionInr.toFixed(0)}/u pre-ad
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSkuId(row.sku.skuId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenListingAudit(row.sku.skuId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 border border-indigo-500/30 px-2 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
                        >
                          CVR Fix
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organic vs Ad Sales + Unit Economics Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                Organic Sales vs Ad Sales & Ad Spend (INR)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track whether Exact Match ad spend is lifting organic sales velocity across your 5 pilot SKUs.
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Organic" stackId="a" fill="#10b981" name="Organic Sales (₹)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="AdSales" stackId="a" fill="#38bdf8" name="Ad Sales (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="AdSpend" fill="#f59e0b" name="Ad Spend (₹)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Optimization Checklist */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="h-4 w-4 text-indigo-500" />
            Weekly Amazon.in Optimization Cadence
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Strict capital-preservation routine for your Easy Ship re-launch.
          </p>
          <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
            <li className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <span className="font-semibold text-slate-900 dark:text-white">Mon — Inventory & Buy Box Gate:</span>{' '}
              Pause Broad/Auto on any SKU with &lt;15 days Easy Ship cover (currently{' '}
              <span className="font-semibold text-rose-500">{lowStockCount} SKU</span>).
            </li>
            <li className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <span className="font-semibold text-slate-900 dark:text-white">Tue — Bleeder & Policy Purge:</span>{' '}
              Download Search Term Report, upload Bulk Negative CSV for ≥8-click zero-order & restricted medical terms.
            </li>
            <li className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <span className="font-semibold text-slate-900 dark:text-white">Thu — Exact Winner Harvesting:</span>{' '}
              Promote ≥2-order, ≥12% CVR search terms into Exact Rank campaigns & negate in source Auto/Broad.
            </li>
            <li className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <span className="font-semibold text-slate-900 dark:text-white">Sat — CVR & Placement Audit:</span>{' '}
              Shift budget from Product Pages to Top-of-Search where CVR &gt;12%; fix listings with Unit Session % &lt;8%.
            </li>
          </ul>
        </div>
      </div>

      {/* Per-SKU Economics & Inventory Editor Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {editingRow.sku.productName} ({editingRow.sku.packSize})
                </h3>
                <p className="text-xs text-slate-500">{editingRow.sku.skuId}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSkuId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <NumField
                label="Amazon Selling Price (₹)"
                value={editingRow.sku.amazonPrice ?? 0}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { amazonPrice: v })}
              />
              <NumField
                label="Cost Price / COGS (₹)"
                value={editingRow.sku.costPrice}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { costPrice: v })}
              />
              <NumField
                label="Referral Fee (%)"
                value={editingRow.sku.referralFeePct}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { referralFeePct: v })}
              />
              <NumField
                label="Easy Ship + Closing Fee (₹)"
                value={editingRow.sku.easyShipFeeInr}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { easyShipFeeInr: v })}
              />
              <NumField
                label="RTO / Return Buffer (%)"
                value={editingRow.sku.rtoReturnPct}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { rtoReturnPct: v })}
              />
              <NumField
                label="Available Stock (Units)"
                value={editingRow.sku.stockUnits}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { stockUnits: v })}
              />
              <NumField
                label="Avg Daily Units Sold"
                value={editingRow.sku.avgDailyUnits}
                onChange={(v) => onUpdateSku(editingRow.sku.skuId, { avgDailyUnits: v })}
              />
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Lifecycle Stage
                </label>
                <select
                  value={editingRow.sku.lifecycleStage}
                  onChange={(e) =>
                    onUpdateSku(editingRow.sku.skuId, {
                      lifecycleStage: e.target.value as LifecycleStage,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Re-Launch">Re-Launch</option>
                  <option value="Rank">Rank</option>
                  <option value="Scale">Scale</option>
                  <option value="Profit">Profit</option>
                </select>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Net Revenue (ex-GST {editingRow.sku.gstPct}%):</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  ₹{editingRow.econ.netRevenueExGst.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Referral + Easy Ship + RTO Buffer:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  -₹
                  {(
                    editingRow.econ.referralFeeInr +
                    editingRow.econ.easyShipAndClosingInr +
                    editingRow.econ.rtoAllowanceInr
                  ).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Pre-Ad Net Contribution / True Break-Even ACoS:
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{editingRow.econ.netContributionInr.toFixed(2)} ({editingRow.econ.netContributionPct}%)
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setEditingSkuId(null)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function KpiCard({
  label,
  value,
  sub,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  sub: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
}) {
  const toneClass =
    tone === 'good'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'warn'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'bad'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-slate-900 dark:text-white';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className={`mt-1 text-xl font-bold tabular-nums ${toneClass}`}>{value}</div>
      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{sub}</div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-500 mb-1">{label}</label>
      <input
        type="number"
        step="0.01"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
      />
    </div>
  );
}
