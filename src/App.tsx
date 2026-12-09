import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Lock,
  Moon,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { ListingAuditTab } from './components/ListingAuditTab';
import { OptimizationEngineTab } from './components/OptimizationEngineTab';
import { PilotCommandCenter } from './components/PilotCommandCenter';
import { ReportsUploader } from './components/ReportsUploader';
import { ScalingSimulatorTab } from './components/ScalingSimulatorTab';
import {
  buildDefaultProductMaster,
  DEFAULT_PILOT_SKU_IDS,
} from './data/productMaster';
import {
  SAMPLE_BUSINESS_REPORTS,
  SAMPLE_PLACEMENTS,
  SAMPLE_SEARCH_TERMS,
} from './data/sampleReports';
import {
  BusinessReportRow,
  OptimizationRuleConfig,
  PlacementRow,
  ProductMasterItem,
  SearchTermRow,
} from './types/amazon';
import { DEFAULT_RULE_CONFIG } from './utils/economics';
import { runOptimizationEngine } from './utils/optimizer';

type ActiveTab = 'command' | 'reports' | 'optimizer' | 'listing' | 'simulator';

const STORAGE_KEY = 'nutramount_amazon_ppc_state_v2';
const PREFERRED_REAL_PILOT = [
  'NM-AYU-SHIGOLD-RES-20',
  'NM-AYU-ASHGOLD-CAP-60',
  'NM-NUT-DIABCARE-CAP-60',
  'NM-NUT-GLUTA-CAP-60',
  'NM-NUT-PCOSCARE-TAB-60',
];

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('command');
  const [productMaster, setProductMaster] = useState<ProductMasterItem[]>(() =>
    buildDefaultProductMaster()
  );
  const [pilotSkuIds, setPilotSkuIds] = useState<string[]>(DEFAULT_PILOT_SKU_IDS);
  const [searchTerms, setSearchTerms] = useState<SearchTermRow[]>(SAMPLE_SEARCH_TERMS);
  const [placements, setPlacements] = useState<PlacementRow[]>(SAMPLE_PLACEMENTS);
  const [businessReports, setBusinessReports] = useState<BusinessReportRow[]>(
    SAMPLE_BUSINESS_REPORTS
  );
  const [ruleConfig, setRuleConfig] = useState<OptimizationRuleConfig>(DEFAULT_RULE_CONFIG);
  const [usingSampleData, setUsingSampleData] = useState<boolean>(true);
  const [selectedListingSkuId, setSelectedListingSkuId] = useState<string>(
    DEFAULT_PILOT_SKU_IDS[1]
  );

  // Restore saved local state strictly from this browser's localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        darkMode: boolean;
        pilotSkuIds: string[];
        ruleConfig: OptimizationRuleConfig;
        productMaster: ProductMasterItem[];
        searchTerms: SearchTermRow[];
        placements: PlacementRow[];
        businessReports: BusinessReportRow[];
        usingSampleData: boolean;
      }>;
      if (typeof parsed.darkMode === 'boolean') setDarkMode(parsed.darkMode);
      if (Array.isArray(parsed.productMaster) && parsed.productMaster.length > 0) {
        setProductMaster(parsed.productMaster);
      }
      if (Array.isArray(parsed.searchTerms) && parsed.searchTerms.length > 0) {
        setSearchTerms(parsed.searchTerms);
      }
      if (Array.isArray(parsed.placements) && parsed.placements.length > 0) {
        setPlacements(parsed.placements);
      }
      if (Array.isArray(parsed.businessReports) && parsed.businessReports.length > 0) {
        setBusinessReports(parsed.businessReports);
      }
      if (Array.isArray(parsed.pilotSkuIds) && parsed.pilotSkuIds.length > 0) {
        setPilotSkuIds(parsed.pilotSkuIds);
      }
      if (parsed.ruleConfig) setRuleConfig(parsed.ruleConfig);
      if (typeof parsed.usingSampleData === 'boolean') {
        setUsingSampleData(parsed.usingSampleData);
      }
    } catch {
      // Ignore corrupted localStorage cleanly
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          darkMode,
          pilotSkuIds,
          ruleConfig,
          productMaster,
          searchTerms,
          placements,
          businessReports,
          usingSampleData,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    darkMode,
    pilotSkuIds,
    ruleConfig,
    productMaster,
    searchTerms,
    placements,
    businessReports,
    usingSampleData,
  ]);

  const pilotSkus = useMemo(
    () => productMaster.filter((item) => pilotSkuIds.includes(item.skuId)),
    [productMaster, pilotSkuIds]
  );

  const optimizationBundle = useMemo(
    () =>
      runOptimizationEngine(
        pilotSkus,
        searchTerms,
        placements,
        businessReports,
        ruleConfig
      ),
    [pilotSkus, searchTerms, placements, businessReports, ruleConfig]
  );

  const handleUpdateSku = (skuId: string, patch: Partial<ProductMasterItem>) => {
    setProductMaster((prev) =>
      prev.map((item) => (item.skuId === skuId ? { ...item, ...patch } : item))
    );
  };

  const handleTogglePilotSku = (skuId: string) => {
    setPilotSkuIds((prev) => {
      if (prev.includes(skuId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== skuId);
      }
      return [...prev, skuId];
    });
  };

  const handleProductMasterLoaded = (items: ProductMasterItem[]) => {
    setProductMaster(items);
    setUsingSampleData(false);
    // Auto-pin the preferred 5 Nutramount Pilot SKUs if present, otherwise top 5 Amazon-priced SKUs
    const itemIds = new Set(items.map((i) => i.skuId));
    const matchedPreferred = PREFERRED_REAL_PILOT.filter((id) => itemIds.has(id));
    if (matchedPreferred.length > 0) {
      setPilotSkuIds(matchedPreferred);
      setSelectedListingSkuId(matchedPreferred[0]);
    } else {
      const top5 = items.filter((i) => (i.amazonPrice ?? 0) > 0).slice(0, 5).map((i) => i.skuId);
      const fallback = top5.length > 0 ? top5 : items.slice(0, 5).map((i) => i.skuId);
      setPilotSkuIds(fallback);
      if (fallback[0]) setSelectedListingSkuId(fallback[0]);
    }
  };

  const handleResetSampleData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setProductMaster(buildDefaultProductMaster());
    setPilotSkuIds(DEFAULT_PILOT_SKU_IDS);
    setSearchTerms(SAMPLE_SEARCH_TERMS);
    setPlacements(SAMPLE_PLACEMENTS);
    setBusinessReports(SAMPLE_BUSINESS_REPORTS);
    setRuleConfig(DEFAULT_RULE_CONFIG);
    setUsingSampleData(true);
    setSelectedListingSkuId(DEFAULT_PILOT_SKU_IDS[1]);
  };

  const handleOpenListingAudit = (skuId: string) => {
    setSelectedListingSkuId(skuId);
    setActiveTab('listing');
  };

  const navTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'command', label: 'Pilot 5-SKU Command Center', icon: Activity },
    { id: 'reports', label: 'Amazon Reports & Master', icon: UploadCloud },
    {
      id: 'optimizer',
      label: 'PPC Optimization Engine',
      icon: Sparkles,
      badge:
        optimizationBundle.bleeders.length +
        optimizationBundle.winners.length +
        optimizationBundle.bidAdjustments.length,
    },
    {
      id: 'listing',
      label: 'Listing & CVR Audit',
      icon: ShieldCheck,
      badge: optimizationBundle.listingAlerts.length,
    },
    { id: 'simulator', label: 'Scaling Simulator (5→120)', icon: Rocket },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Executive Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white shadow-sm">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
                    Amazon.in PPC Command Center
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Lock className="h-2.5 w-2.5" />
                    Client-Side Only (Zero Server Storage)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Brand Registered • Easy Ship Re-Launch • {pilotSkus.length} Active Pilot SKUs / {productMaster.length} Master Catalog
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`hidden md:inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  usingSampleData
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {usingSampleData
                  ? 'Sanitized Demo Data (Click to Upload Real Master)'
                  : 'Live Local Data Loaded'}
              </button>
              {!usingSampleData && (
                <button
                  type="button"
                  onClick={handleResetSampleData}
                  title="Wipe uploaded data from browser localStorage"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Wipe Local Data
                </button>
              )}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="Toggle dark mode"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="-mb-px flex gap-1 overflow-x-auto pb-0">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'command' && (
          <PilotCommandCenter
            pilotSkus={pilotSkus}
            businessReports={businessReports}
            searchTerms={searchTerms}
            ruleConfig={ruleConfig}
            estMonthlySavings={optimizationBundle.estMonthlySavings}
            onUpdateSku={handleUpdateSku}
            onOpenListingAudit={handleOpenListingAudit}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsUploader
            productMaster={productMaster}
            pilotSkus={pilotSkus}
            searchTermsCount={searchTerms.length}
            placementsCount={placements.length}
            businessReportsCount={businessReports.length}
            usingSampleData={usingSampleData}
            onProductMasterLoaded={handleProductMasterLoaded}
            onSearchTermsLoaded={(rows) => {
              setSearchTerms(rows);
              setUsingSampleData(false);
            }}
            onPlacementsLoaded={(rows) => {
              setPlacements(rows);
              setUsingSampleData(false);
            }}
            onBusinessReportsLoaded={(rows) => {
              setBusinessReports(rows);
              setUsingSampleData(false);
            }}
            onResetSampleData={handleResetSampleData}
          />
        )}

        {activeTab === 'optimizer' && (
          <OptimizationEngineTab
            bundle={optimizationBundle}
            pilotSkus={pilotSkus}
            ruleConfig={ruleConfig}
            onUpdateRules={(patch) => setRuleConfig((prev) => ({ ...prev, ...patch }))}
            onOpenListingAudit={handleOpenListingAudit}
          />
        )}

        {activeTab === 'listing' && (
          <ListingAuditTab
            pilotSkus={pilotSkus}
            businessReports={businessReports}
            ruleConfig={ruleConfig}
            selectedSkuId={selectedListingSkuId}
            onSelectSku={setSelectedListingSkuId}
            onUpdateSku={handleUpdateSku}
          />
        )}

        {activeTab === 'simulator' && (
          <ScalingSimulatorTab
            productMaster={productMaster}
            pilotSkuIds={pilotSkuIds}
            businessReports={businessReports}
            ruleConfig={ruleConfig}
            onTogglePilotSku={handleTogglePilotSku}
          />
        )}
      </main>
    </div>
  );
}

export default App;
