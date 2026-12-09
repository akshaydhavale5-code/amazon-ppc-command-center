import React, { useState } from 'react';
import {
  Check,
  Copy,
  Image,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { LISTING_AUDIT_BLUEPRINTS } from '../data/sampleReports';
import {
  BusinessReportRow,
  OptimizationRuleConfig,
  ProductMasterItem,
} from '../types/amazon';
import { calculateUnitEconomics } from '../utils/economics';

interface ListingAuditTabProps {
  pilotSkus: ProductMasterItem[];
  businessReports: BusinessReportRow[];
  ruleConfig: OptimizationRuleConfig;
  selectedSkuId: string;
  onSelectSku: (skuId: string) => void;
  onUpdateSku: (skuId: string, patch: Partial<ProductMasterItem>) => void;
}

export const ListingAuditTab: React.FC<ListingAuditTabProps> = ({
  pilotSkus,
  businessReports,
  ruleConfig,
  selectedSkuId,
  onSelectSku,
  onUpdateSku,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simTargetCvr, setSimTargetCvr] = useState<number>(11.5);

  const activeSku =
    pilotSkus.find((s) => s.skuId === selectedSkuId) ?? pilotSkus[0];
  const br = businessReports.find((r) => r.skuId === activeSku?.skuId);
  const econ = activeSku ? calculateUnitEconomics(activeSku, ruleConfig) : null;
  const resolveBlueprint = (skuId: string) => {
    if (LISTING_AUDIT_BLUEPRINTS[skuId]) return LISTING_AUDIT_BLUEPRINTS[skuId];
    const upper = skuId.toUpperCase();
    if (upper.includes('ASH')) return LISTING_AUDIT_BLUEPRINTS['DEMO-AYU-ASHWA-60'];
    if (upper.includes('PCOS')) return LISTING_AUDIT_BLUEPRINTS['DEMO-NUT-PCOS-60'];
    return undefined;
  };
  const blueprint = activeSku ? resolveBlueprint(activeSku.skuId) : undefined;

  if (!activeSku || !econ) return null;

  const currentCvr = br?.unitSessionPct || 6.0;
  const currentMaxCpc = econ.maxCpcAtCurrentCvr(currentCvr);
  const improvedMaxCpc = econ.maxCpcAtCurrentCvr(simTargetCvr);
  const currentCvrMultiple =
    currentCvr > 0 ? ((simTargetCvr - currentCvr) / currentCvr) * 100 : 0;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* SKU Selector Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {pilotSkus.map((sku) => {
          const skuBr = businessReports.find((b) => b.skuId === sku.skuId);
          const cvr = skuBr?.unitSessionPct ?? 0;
          const isAlert = cvr > 0 && cvr < ruleConfig.listingAlertMaxUnitSessionPct;
          const active = sku.skuId === activeSku.skuId;
          return (
            <button
              key={sku.skuId}
              type="button"
              onClick={() => onSelectSku(sku.skuId)}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                active
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="font-semibold">{sku.productName}</div>
              <div
                className={`text-[10px] ${
                  active
                    ? 'text-indigo-100'
                    : isAlert
                    ? 'text-amber-600 dark:text-amber-400 font-semibold'
                    : 'text-slate-500'
                }`}
              >
                {sku.packSize} • CVR {cvr.toFixed(2)}% {isAlert ? '⚠ Priority Fix' : ''}
              </div>
            </button>
          );
        })}
      </div>

      {/* Click-to-Order (CVR) Financial Impact Simulator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
            <TrendingUp className="h-4 w-4" />
            Click-to-Order (CVR) Ad Economics Multiplier
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Why listing optimization cuts ACoS faster than bid trimming: higher Unit Session % directly raises your Max Affordable CPC.
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Unit Session %:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {currentCvr.toFixed(2)}% (Max CPC ₹{currentMaxCpc.toFixed(2)})
              </span>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Post-Optimization Target CVR:
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {simTargetCvr.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={20}
                step={0.5}
                value={simTargetCvr}
                onChange={(e) => setSimTargetCvr(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">New Max Sustainable CPC:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{improvedMaxCpc.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bid Power / Ad Efficiency Gain:</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {currentCvrMultiple >= 0 ? '+' : ''}
                  {currentCvrMultiple.toFixed(0)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Listing Readiness Toggles */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Conversion Readiness Checklist — {activeSku.productName} ({activeSku.packSize})
            </h3>
            <span className="text-xs text-slate-500">
              {activeSku.reviewsCount} Reviews • {activeSku.rating.toFixed(1)}★
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            {[
              { key: 'hasAPlusContent' as const, label: 'A+ Content Live' },
              { key: 'hasBrandStory' as const, label: 'Brand Story Carousel' },
              { key: 'hasLabReportImage' as const, label: 'NABL / COA Lab Image' },
              { key: 'couponOrSnSActive' as const, label: '5% Coupon + S&S' },
            ].map((toggle) => {
              const on = activeSku[toggle.key];
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() => onUpdateSku(activeSku.skuId, { [toggle.key]: !on })}
                  className={`rounded-xl border p-3 text-left transition ${
                    on
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="font-semibold">{toggle.label}</div>
                  <div className="mt-1 text-[11px] opacity-85">
                    {on ? 'Active (Click to toggle)' : 'Missing — Fix for CVR'}
                  </div>
                </button>
              );
            })}
          </div>

          {blueprint && (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Top Diagnostic Findings for Click-to-Order Improvement:
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {blueprint.currentTitleIssues.map((issue, idx) => (
                  <li key={idx}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Copy-Ready Optimized Listing Blueprint */}
      {blueprint ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Copy-Ready FSSAI/AYUSH-Compliant Title & Bullets
              </h3>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Optimized Mobile-First Title ({blueprint.optimizedTitle.length} chars)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('title', blueprint.optimizedTitle)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400"
                >
                  {copiedKey === 'title' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'title' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed">
                {blueprint.optimizedTitle}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  5 Benefit-Led Bullet Points (Zero Disease-Cure Claims)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('bullets', blueprint.compliantBullets.join('\n'))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400"
                >
                  {copiedKey === 'bullets' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'bullets' ? 'Copied' : 'Copy All'}
                </button>
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {blueprint.compliantBullets.map((b, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-2.5 leading-relaxed"
                  >
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Backend Search Terms ({new Blob([blueprint.backendSearchTerms249Bytes]).size} / 249 bytes)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('backend', blueprint.backendSearchTerms249Bytes)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400"
                >
                  {copiedKey === 'backend' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'backend' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs font-mono text-slate-700 dark:text-slate-300">
                {blueprint.backendSearchTerms249Bytes}
              </p>
            </div>
          </div>

          {/* 7-Slot Image Stack + A+ Content + CVR Levers */}
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <Image className="h-4 w-4 text-sky-500" />
                High-Converting Gallery Image Stack (India Nutraceutical Standard)
              </h3>
              <div className="space-y-2 text-xs">
                {blueprint.imageStackPlan.map((img) => (
                  <div
                    key={img.slot}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-2.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-[11px] font-bold text-sky-600 dark:text-sky-300">
                      {img.slot}
                    </span>
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{img.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{img.purpose}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                A+ Content & Conversion Levers
              </h3>
              <div className="space-y-2 text-xs">
                {blueprint.cvrLevers.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-2.5"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{item.lever}</div>
                      <div className="text-[11px] text-slate-500">{item.impact}</div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.status === 'Ready'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : item.status === 'Priority Fix'
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Recommended A+ Modules:</span>{' '}
                {blueprint.aplusModules.join(' • ')}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 text-xs text-slate-500">
          Universal Nutraceutical CVR Formula for {activeSku.productName}: Lead the first 80 title characters with exact dosage/mg + pack count, place an NABL lab COA in Image Slot 2, remove any disease-cure claims from bullets/backend terms, and enable a 5% green clip coupon + Subscribe & Save.
        </div>
      )}
    </div>
  );
};
