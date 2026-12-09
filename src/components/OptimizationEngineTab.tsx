import React, { useState } from 'react';
import {
  AlertOctagon,
  Download,
  Flame,
  Layers,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { OptimizationRuleConfig, ProductMasterItem } from '../types/amazon';
import { OptimizationBundle } from '../utils/optimizer';
import {
  exportBidAdjustmentsBulkCsv,
  exportExactWinnersBulkCsv,
  exportNegativeKeywordsBulkCsv,
} from '../utils/csvExport';
import { formatInr } from '../utils/economics';

interface OptimizationEngineTabProps {
  bundle: OptimizationBundle;
  pilotSkus: ProductMasterItem[];
  ruleConfig: OptimizationRuleConfig;
  onUpdateRules: (patch: Partial<OptimizationRuleConfig>) => void;
  onOpenListingAudit: (skuId: string) => void;
}

type BucketTab = 'bleeders' | 'winners' | 'bids' | 'listing' | 'architecture';

export const OptimizationEngineTab: React.FC<OptimizationEngineTabProps> = ({
  bundle,
  pilotSkus,
  ruleConfig,
  onUpdateRules,
  onOpenListingAudit,
}) => {
  const [activeBucket, setActiveBucket] = useState<BucketTab>('bleeders');
  const [showRuleSettings, setShowRuleSettings] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header + Bulk Export Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Automated PPC Optimization Engine (Ultra-Strict Capital Preservation)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Rules tuned for dormant Easy Ship re-launch: blocks bleeders at ≥{ruleConfig.bleederClickThreshold} clicks / 0 orders or &gt;{ruleConfig.bleederAcosMultiplier}x Break-Even ACoS, and harvests Exact Rank winners at ≥{ruleConfig.winnerMinCvrPct}% CVR.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRuleSettings((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Tune Rules
            </button>
            <button
              type="button"
              onClick={() => exportNegativeKeywordsBulkCsv(bundle.bleeders)}
              disabled={bundle.bleeders.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export Negatives CSV ({bundle.bleeders.length})
            </button>
            <button
              type="button"
              onClick={() => exportExactWinnersBulkCsv(bundle.winners)}
              disabled={bundle.winners.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export Exact Targets CSV ({bundle.winners.length})
            </button>
            <button
              type="button"
              onClick={() => exportBidAdjustmentsBulkCsv(bundle.bidAdjustments)}
              disabled={bundle.bidAdjustments.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export Bid Changes CSV ({bundle.bidAdjustments.length})
            </button>
          </div>
        </div>

        {/* Collapsible Rule Threshold Editor */}
        {showRuleSettings && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 sm:grid-cols-4 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Bleeder Click Threshold (0 orders)
              </label>
              <input
                type="number"
                value={ruleConfig.bleederClickThreshold}
                onChange={(e) =>
                  onUpdateRules({ bleederClickThreshold: Math.max(1, Number(e.target.value) || 8) })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Max ACoS Multiplier (x Break-Even)
              </label>
              <input
                type="number"
                step="0.1"
                value={ruleConfig.bleederAcosMultiplier}
                onChange={(e) =>
                  onUpdateRules({ bleederAcosMultiplier: Math.max(0.5, Number(e.target.value) || 1.0) })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Winner Min CVR (%)
              </label>
              <input
                type="number"
                value={ruleConfig.winnerMinCvrPct}
                onChange={(e) =>
                  onUpdateRules({ winnerMinCvrPct: Math.max(1, Number(e.target.value) || 12) })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Listing Alert Max Unit Session %
              </label>
              <input
                type="number"
                step="0.5"
                value={ruleConfig.listingAlertMaxUnitSessionPct}
                onChange={(e) =>
                  onUpdateRules({
                    listingAlertMaxUnitSessionPct: Math.max(1, Number(e.target.value) || 8),
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
              />
            </div>
          </div>
        )}

        {/* Bucket Tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
          {[
            {
              id: 'bleeders' as const,
              label: `Bleeders & Negatives (${bundle.bleeders.length})`,
              icon: Flame,
            },
            {
              id: 'winners' as const,
              label: `Winners to Scale (${bundle.winners.length})`,
              icon: TrendingUp,
            },
            {
              id: 'bids' as const,
              label: `Bid & Placement (${bundle.bidAdjustments.length})`,
              icon: Target,
            },
            {
              id: 'listing' as const,
              label: `Listing / CVR Alerts (${bundle.listingAlerts.length})`,
              icon: AlertOctagon,
            },
            {
              id: 'architecture' as const,
              label: '5-Campaign Architecture Blueprint',
              icon: Layers,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeBucket === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveBucket(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bucket 1: Bleeders & Negatives */}
      {activeBucket === 'bleeders' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Wasted spend flagged:{' '}
              <span className="font-bold text-rose-600 dark:text-rose-400">
                {formatInr(bundle.totalBleederSpend)}
              </span>{' '}
              • Est. Monthly Savings:{' '}
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatInr(bundle.estMonthlySavings)}/mo
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">SKU & Campaign</th>
                  <th className="px-3 py-3">Customer Search Term</th>
                  <th className="px-3 py-3">Action</th>
                  <th className="px-3 py-3 text-right">Clicks / Orders</th>
                  <th className="px-3 py-3 text-right">Spend</th>
                  <th className="px-3 py-3 text-right">ACoS vs BE</th>
                  <th className="px-4 py-3">Flag Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bundle.bleeders.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{b.productName}</div>
                      <div className="text-[11px] text-slate-500">{b.campaignName}</div>
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900 dark:text-white">
                      “{b.searchTerm}”
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          b.severity === 'Compliance'
                            ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {b.matchTypeSuggested}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {b.clicks} / {b.orders}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                      {formatInr(b.spend)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {b.orders > 0 ? `${b.acos.toFixed(1)}%` : '∞'} / {b.breakEvenAcos.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-300">
                      {b.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bucket 2: Winners to Scale */}
      {activeBucket === 'winners' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product & Source Campaign</th>
                  <th className="px-3 py-3">Winning Search Term</th>
                  <th className="px-3 py-3 text-right">Orders / CVR</th>
                  <th className="px-3 py-3 text-right">ACoS vs Target</th>
                  <th className="px-3 py-3">Promote To Exact Rank Campaign</th>
                  <th className="px-4 py-3 text-right">Suggested Bid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bundle.winners.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{w.productName}</div>
                      <div className="text-[11px] text-slate-500">{w.sourceCampaign}</div>
                    </td>
                    <td className="px-3 py-3 font-medium text-emerald-600 dark:text-emerald-400">
                      “{w.searchTerm}”
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {w.orders} orders • {w.cvr.toFixed(1)}% CVR
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {w.acos.toFixed(1)}%
                      </span>{' '}
                      / ≤{w.targetAcos.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3">
                      <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px]">
                        {w.suggestedExactCampaign}
                      </code>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        + Add Negative Exact in {w.sourceCampaign}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                      ₹{w.suggestedStartingBid.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bucket 3: Bid & Placement Adjustments */}
      {activeBucket === 'bids' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">SKU & Campaign</th>
                  <th className="px-3 py-3">Placement</th>
                  <th className="px-3 py-3 text-right">CPC vs Max CPC</th>
                  <th className="px-3 py-3 text-right">Modifier Change</th>
                  <th className="px-3 py-3">Action</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bundle.bidAdjustments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{a.productName}</div>
                      <div className="text-[11px] text-slate-500">{a.campaignName}</div>
                    </td>
                    <td className="px-3 py-3 font-medium">{a.placement}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      ₹{a.currentCpc.toFixed(1)} / Max ₹{a.maxSustainableCpc.toFixed(1)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold">
                      +{a.currentModifierPct}% → +{a.recommendedModifierPct}%
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          a.action === 'Push Top-of-Search'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        }`}
                      >
                        {a.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-300">
                      {a.rationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bucket 4: Listing & Conversion Alerts */}
      {activeBucket === 'listing' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bundle.listingAlerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-xl border border-amber-500/30 bg-white dark:bg-slate-900/70 p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                    High CTR ({alert.ctr}%) + Low CVR ({alert.unitSessionPct}%)
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {alert.productName}
                  </h3>
                  <p className="text-xs text-slate-500">{alert.primaryBottleneck}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenListingAudit(alert.skuId)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Open CVR Blueprint
                </button>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {alert.checklistFixes.map((fix, idx) => (
                  <li key={idx}>{fix}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Bucket 5: Campaign Architecture Blueprint */}
      {activeBucket === 'architecture' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recommended Amazon.in Account Structure (Per Pilot SKU)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Single-SKU campaign isolation prevents high-volume SKUs from starving chronic/niche SKUs like PCOS Care or Diabetic Care.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Campaign Tier</th>
                  <th className="px-3 py-3">Ad Type & Targeting</th>
                  <th className="px-3 py-3">Budget Share</th>
                  <th className="px-3 py-3">Bid Strategy</th>
                  <th className="px-4 py-3">Purpose & Guardrail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <td className="px-4 py-3 font-semibold">1. Exact Rank Core</td>
                  <td className="px-3 py-3">SP • Manual Exact (3–7 proven KWs)</td>
                  <td className="px-3 py-3">45%</td>
                  <td className="px-3 py-3">Dynamic Down Only + Top of Search (+15–30%)</td>
                  <td className="px-4 py-3">Drive Page 1 organic rank on highest-CVR buyer queries</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">2. Long-Tail Phrase</td>
                  <td className="px-3 py-3">SP • Manual Phrase (5–10 high-intent phrases)</td>
                  <td className="px-3 py-3">20%</td>
                  <td className="px-3 py-3">Dynamic Down Only (Max CPC cap)</td>
                  <td className="px-4 py-3">Discover buyer-intent modifiers (mg, veg caps, 60 count)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">3. Controlled Auto</td>
                  <td className="px-3 py-3">SP • Auto (Close & Substitutes only; pause Loose/Complements initially)</td>
                  <td className="px-3 py-3">15%</td>
                  <td className="px-3 py-3">Low Bid (₹8–₹12) + Weekly Negative Harvest</td>
                  <td className="px-4 py-3">Low-CPC discovery; negate ≥8-click 0-order terms every Tuesday</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">4. ASIN & Brand Defense</td>
                  <td className="px-3 py-3">SP Product Targeting + Sponsored Display</td>
                  <td className="px-3 py-3">10%</td>
                  <td className="px-3 py-3">Target weaker-rated/higher-priced rivals + own 30 vs 60 pack</td>
                  <td className="px-4 py-3">Protect PDP from competitor ads & cross-sell 60-cap / 20g packs</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">5. Branded Video (SBV)</td>
                  <td className="px-3 py-3">Sponsored Brands Video (Brand Registered)</td>
                  <td className="px-3 py-3">10%</td>
                  <td className="px-3 py-3">Exact core terms (15–30s COA / Dissolution video)</td>
                  <td className="px-4 py-3">2x higher CTR & trust vs static SP ads; ideal once stock &gt;25 days</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 p-3 text-xs text-slate-600 dark:text-slate-300">
            Active Pilot Daily Budget Total:{' '}
            <span className="font-bold text-slate-900 dark:text-white">
              {formatInr(pilotSkus.reduce((s, k) => s + k.dailyBudgetInr, 0))}/day
            </span>{' '}
            ({formatInr(pilotSkus.reduce((s, k) => s + k.dailyBudgetInr, 0) * 30)}/mo cap under Ultra-Strict re-launch).
          </div>
        </div>
      )}
    </div>
  );
};
