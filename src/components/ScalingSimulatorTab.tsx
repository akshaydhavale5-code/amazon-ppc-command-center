import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Plus,
  Rocket,
  Search,
  Sliders,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BusinessReportRow,
  OptimizationRuleConfig,
  ProductMasterItem,
} from '../types/amazon';
import { calculateUnitEconomics, formatInr, getDaysOfCover } from '../utils/economics';

interface ScalingSimulatorTabProps {
  productMaster: ProductMasterItem[];
  pilotSkuIds: string[];
  businessReports: BusinessReportRow[];
  ruleConfig: OptimizationRuleConfig;
  onTogglePilotSku: (skuId: string) => void;
}

export const ScalingSimulatorTab: React.FC<ScalingSimulatorTabProps> = ({
  productMaster,
  pilotSkuIds,
  businessReports,
  ruleConfig,
  onTogglePilotSku,
}) => {
  const [dailyBudgetPerSku, setDailyBudgetPerSku] = useState(400);
  const [targetTacosPct, setTargetTacosPct] = useState(14);
  const [rtoPct, setRtoPct] = useState(12);
  const [snsRepeatPct, setSnsRepeatPct] = useState(18);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<'ALL' | 'Nutramount' | 'Aryayog'>('ALL');
  const [onlyAmazonPriced, setOnlyAmazonPriced] = useState(false);

  const pilotSkus = productMaster.filter((m) => pilotSkuIds.includes(m.skuId));

  const avgNetMarginPct = useMemo(() => {
    const valid = pilotSkus
      .map((s) => {
        const patched = { ...s, rtoReturnPct: rtoPct };
        return calculateUnitEconomics(patched, ruleConfig).netContributionPct;
      })
      .filter((v) => v > 0);
    if (valid.length === 0) return 38;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
  }, [pilotSkus, rtoPct, ruleConfig]);

  // Simulate scaling from 5 SKUs -> 15 -> 30 -> 60 -> 90 -> 120 SKUs
  const roadmapData = useMemo(() => {
    const cohorts = [5, 15, 30, 60, 90, 120];
    return cohorts.map((skuCount) => {
      const monthlyAdSpend = skuCount * dailyBudgetPerSku * 30;
      const tacosFactor = Math.max(0.05, targetTacosPct / 100);
      const baseMonthlyRevenue = monthlyAdSpend / tacosFactor;
      const snsLiftRevenue = baseMonthlyRevenue * (snsRepeatPct / 100) * 0.45; // Repeat organic orders at 0 ad spend
      const totalMonthlyRevenue = baseMonthlyRevenue + snsLiftRevenue;
      const preAdContribution = totalMonthlyRevenue * (avgNetMarginPct / 100);
      const netProfit = preAdContribution - monthlyAdSpend;

      return {
        cohort: `${skuCount} SKUs`,
        skuCount,
        monthlyAdSpend: Math.round(monthlyAdSpend),
        monthlyRevenue: Math.round(totalMonthlyRevenue),
        netProfit: Math.round(netProfit),
      };
    });
  }, [dailyBudgetPerSku, targetTacosPct, snsRepeatPct, avgNetMarginPct]);

  const pilotProjection = roadmapData[0];
  const fullScaleProjection = roadmapData[roadmapData.length - 1];

  const reportBySku = new Map(businessReports.map((r) => [r.skuId, r]));

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return productMaster
      .filter((item) => {
        if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;
        if (onlyAmazonPriced && !item.amazonPrice) return false;
        if (!q) return true;
        return (
          item.skuId.toLowerCase().includes(q) ||
          item.productName.toLowerCase().includes(q) ||
          item.productType.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [productMaster, catalogSearch, brandFilter, onlyAmazonPriced]);

  return (
    <div className="space-y-6">
      {/* Simulator Controls + Projection */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Sliders className="h-4 w-4 text-indigo-500" />
            5 → 120 SKU Scaling Simulator (INR)
          </div>

          <SliderRow
            label="Daily Ad Budget / SKU"
            display={`${formatInr(dailyBudgetPerSku)}/day`}
            min={200}
            max={2000}
            step={50}
            value={dailyBudgetPerSku}
            onChange={setDailyBudgetPerSku}
          />
          <SliderRow
            label="Target Blended TACoS"
            display={`${targetTacosPct}%`}
            min={8}
            max={30}
            step={1}
            value={targetTacosPct}
            onChange={setTargetTacosPct}
          />
          <SliderRow
            label="Easy Ship / COD RTO Rate"
            display={`${rtoPct}%`}
            min={3}
            max={22}
            step={1}
            value={rtoPct}
            onChange={setRtoPct}
          />
          <SliderRow
            label="Subscribe & Save Repeat Rate"
            display={`${snsRepeatPct}%`}
            min={0}
            max={45}
            step={2}
            value={snsRepeatPct}
            onChange={setSnsRepeatPct}
          />

          <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Avg Pre-Ad Contribution (Post-RTO):</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {avgNetMarginPct.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">5-SKU Pilot Monthly Profit Est.:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatInr(pilotProjection?.netProfit ?? 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">120-SKU Catalog Monthly Profit Est.:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {formatInr(fullScaleProjection?.netProfit ?? 0)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Rocket className="h-4 w-4 text-emerald-500" />
                Catalog Expansion Curve (Monthly Revenue vs Net Profit)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unlock batches of 5 SKUs only after current cohort hits TACoS &lt;15% and Page 1 organic rank.
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={roadmapData} margin={{ top: 10, right: 16, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="cohort" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                />
                <Tooltip
                  formatter={(val: number) => formatInr(val)}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="monthlyRevenue"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.2}
                  name="Monthly Gross Revenue"
                />
                <Area
                  type="monotone"
                  dataKey="netProfit"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.3}
                  name="Est. Net Profit (Post-Ads & RTO)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pilot Graduation Checklist */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          Pilot Graduation Tracker (Unlock Batch 2: SKUs #6–10)
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Criteria to graduate a SKU to Profit/Scale mode: TACoS &lt;15%, Page 1 Organic Rank, 30+ Reviews, and &gt;25 Days Inventory Cover.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Pilot SKU</th>
                <th className="px-3 py-2.5 text-center">TACoS &lt;15%</th>
                <th className="px-3 py-2.5 text-center">Page 1 Rank</th>
                <th className="px-3 py-2.5 text-center">30+ Reviews</th>
                <th className="px-3 py-2.5 text-center">Stock &gt;25d</th>
                <th className="px-4 py-2.5 text-right">Graduation Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {pilotSkus.map((sku) => {
                const br = reportBySku.get(sku.skuId);
                const tacos =
                  br && br.orderedProductSales > 0
                    ? (br.adSpend / br.orderedProductSales) * 100
                    : 0;
                const days = getDaysOfCover(sku);
                const checks = [
                  tacos > 0 && tacos < 15,
                  sku.organicRankPage1,
                  sku.reviewsCount >= 30,
                  days >= 25,
                ];
                const score = checks.filter(Boolean).length;

                return (
                  <tr key={sku.skuId}>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {sku.productName} ({sku.packSize})
                    </td>
                    {checks.map((ok, idx) => (
                      <td key={idx} className="px-3 py-3 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            ok
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {ok ? 'PASS' : 'PENDING'}
                        </span>
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right font-bold">
                      {score}/4 {score === 4 ? '• Graduated!' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 134-SKU Product Master Explorer (Queue Next Pilot Batch) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-500" />
              Full Nutramount & Aryayog Product Master ({productMaster.length} SKUs) — Swap/Select Active Pilot
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pin or swap any SKU into your active Command Center cohort ({pilotSkuIds.length} active).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search SKU or name..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <select
              value={brandFilter}
              onChange={(e) =>
                setBrandFilter(e.target.value as 'ALL' | 'Nutramount' | 'Aryayog')
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Brands</option>
              <option value="Nutramount">Nutramount</option>
              <option value="Aryayog">Aryayog</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAmazonPriced}
                onChange={(e) => setOnlyAmazonPriced(e.target.checked)}
                className="rounded"
              />
              Amazon-Priced Only
            </label>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">SKU ID</th>
                <th className="px-3 py-2.5">Product & Brand</th>
                <th className="px-3 py-2.5 text-right">MRP / Amazon ₹</th>
                <th className="px-3 py-2.5 text-right">Cost Price</th>
                <th className="px-3 py-2.5 text-right">Break-Even ACoS</th>
                <th className="px-3 py-2.5 text-right">Pilot Cohort</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredCatalog.map((item) => {
                const isPilot = pilotSkuIds.includes(item.skuId);
                const econ = calculateUnitEconomics(item, ruleConfig);
                return (
                  <tr key={item.skuId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-mono text-[11px]">{item.skuId}</td>
                    <td className="px-3 py-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.productName}
                      </span>{' '}
                      <span className="text-slate-500">({item.packSize})</span>
                      <span className="ml-1.5 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px]">
                        {item.brand}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      ₹{item.mrp || '—'} /{' '}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.amazonPrice ? `₹${item.amazonPrice}` : 'Not Priced'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {item.costPrice ? `₹${item.costPrice.toFixed(0)}` : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {econ.netContributionPct > 0 ? `${econ.netContributionPct}%` : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onTogglePilotSku(item.skuId)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          isPilot
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-600 hover:text-white'
                        }`}
                      >
                        {isPilot ? 'Active Pilot' : (
                          <>
                            <Plus className="h-3 w-3" /> Add
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

function SliderRow({
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-600 dark:text-slate-300 font-medium">{label}</span>
        <span className="font-bold text-slate-900 dark:text-white">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600"
      />
    </div>
  );
}
