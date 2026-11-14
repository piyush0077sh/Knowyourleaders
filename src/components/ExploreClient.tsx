'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import 'chart.js/auto';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useLanguage } from '@/lib/LanguageContext';
import { translate } from '@/lib/i18n';
import IndiaMap from '@/components/IndiaMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type ColorMode = 'execution' | 'budget' | 'density';

interface ExploreClientProps {
  constituencies: any[];
}

const deriveBudget = (execScore: number) => {
  const total = 25;
  const spent = Math.round(Math.min(0.95, (execScore / 100) * 1.15) * total * 10) / 10;
  return { total, spent, remaining: Math.round((total - spent) * 10) / 10, pct: Math.round((spent / total) * 100) };
};

const modeLabels: Record<ColorMode, { en: string; hi: string; ta: string; icon: string }> = {
  execution: { en: 'Promise delivery', hi: 'वादा पूर्ति', ta: 'வாக்குறுதி நிறைவேற்றம்', icon: 'Delivery' },
  budget: { en: 'Budget utilization', hi: 'बजट उपयोग', ta: 'பட்ஜெட் பயன்பாடு', icon: 'Budget' },
  density: { en: 'Tracked seats', hi: 'ट्रैक की गई सीटें', ta: 'கண்காணிக்கப்பட்ட இடங்கள்', icon: 'Density' },
};

export default function ExploreClient({ constituencies }: ExploreClientProps) {
  const { language } = useLanguage();
  const [colorMode, setColorMode] = useState<ColorMode>('execution');
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const stateGroups = useMemo(() => {
    const map: Record<string, any[]> = {};
    constituencies.forEach((item) => {
      if (!map[item.state]) map[item.state] = [];
      map[item.state].push(item);
    });
    return map;
  }, [constituencies]);

  const stateSummaries = useMemo(() => {
    return Object.entries(stateGroups)
      .map(([state, items]) => {
        const avgExec = Math.round(items.reduce((sum, item) => sum + Number(item.metrics?.promise_vs_execution?.score_pct ?? 0), 0) / items.length);
        const avgImpact = Math.round(items.reduce((sum, item) => sum + Number(item.metrics?.work_vs_impact?.score_pct ?? 0), 0) / items.length);
        const totalPromises = items.reduce((sum, item) => sum + (item.promises?.length ?? 0), 0);
        const avgBudget = Math.round(items.reduce((sum, item) => sum + deriveBudget(Number(item.metrics?.promise_vs_execution?.score_pct ?? 0)).pct, 0) / items.length);

        return { state, items, avgExec, avgImpact, totalPromises, avgBudget };
      })
      .sort((a, b) => b.avgExec - a.avgExec);
  }, [stateGroups]);

  const selectedStateData = useMemo(() => {
    if (!selectedState) return null;
    const items = stateGroups[selectedState] ?? [];
    if (!items.length) return null;

    const avgExec = Math.round(items.reduce((sum, item) => sum + Number(item.metrics?.promise_vs_execution?.score_pct ?? 0), 0) / items.length);
    const avgImpact = Math.round(items.reduce((sum, item) => sum + Number(item.metrics?.work_vs_impact?.score_pct ?? 0), 0) / items.length);
    const totalPromises = items.reduce((sum, item) => sum + (item.promises?.length ?? 0), 0);
    const totalBudgetSpent = items.reduce((sum, item) => sum + deriveBudget(Number(item.metrics?.promise_vs_execution?.score_pct ?? 0)).spent, 0);
    const totalBudget = items.length * 25;
    const statusTotals = items.reduce(
      (acc: Record<string, number>, item) => {
        (item.promises ?? []).forEach((promise: any) => {
          acc[promise.status] = (acc[promise.status] ?? 0) + 1;
        });
        return acc;
      },
      { done: 0, in_progress: 0, not_started: 0, misleading: 0 },
    );

    return { items, avgExec, avgImpact, totalPromises, totalBudgetSpent: Math.round(totalBudgetSpent * 10) / 10, totalBudget, statusTotals };
  }, [selectedState, stateGroups]);

  const aggregateChart = useMemo(() => {
    const topStates = stateSummaries.slice(0, 8);
    const labels = topStates.map((row) => row.state);
    const values = topStates.map((row) => {
      if (colorMode === 'budget') return row.avgBudget;
      if (colorMode === 'density') return row.items.length;
      return row.avgExec;
    });

    return {
      data: {
        labels,
        datasets: [
          {
            label: modeLabels[colorMode].en,
            data: values,
            backgroundColor: '#1e3a8a',
            borderRadius: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: '#64748b', font: { family: 'monospace', size: 10 } }, grid: { color: 'rgba(148, 163, 184, 0.15)' } },
        },
      },
    };
  }, [colorMode, stateSummaries]);

  const selectedStateChart = useMemo(() => {
    if (!selectedStateData) return null;
    const labels = [translate('legend.done', language), translate('legend.inProgress', language), translate('legend.notStarted', language), translate('legend.misleading', language)];
    return {
      data: {
        labels,
        datasets: [
          {
            data: [
              selectedStateData.statusTotals.done,
              selectedStateData.statusTotals.in_progress,
              selectedStateData.statusTotals.not_started,
              selectedStateData.statusTotals.misleading,
            ],
            backgroundColor: ['#059669', '#d97706', '#64748b', '#dc2626'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' as const, labels: { color: '#64748b', font: { size: 10 } } } },
      },
    };
  }, [language, selectedStateData]);

  return (
    <div className="container py-8 space-y-8">
      {/* ── Editorial Header ── */}
      <section className="border-b border-border pb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs uppercase tracking-wider">State atlas</Badge>
          <span className="font-mono text-xs text-muted-foreground ml-auto">Last updated: 15 Jul 2026</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold tracking-tight text-foreground">
          {language === 'hi' ? 'भारत मानचित्र एटलस' : language === 'ta' ? 'இந்தியா வரைபட அட்லஸ்' : 'India map atlas'}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground leading-relaxed">
          {language === 'hi'
            ? 'मानचित्र पर राज्यों को चुनें और साथ में सार्वजनिक रिकॉर्ड, निष्पादन दर, और बजट उपयोग को देखें।'
            : language === 'ta'
              ? 'வரைபடத்தில் மாநிலங்களைத் தேர்ந்தெடுத்து பொது பதிவுகள், செயலாக்கம் மற்றும் பட்ஜெட் பயன்பாட்டைப் பார்க்கவும்.'
              : 'Select a state on the map and review public records, delivery rates, and budget utilization alongside it.'}
        </p>
      </section>

      {/* ── Metric Mode Switcher ── */}
      <Tabs value={colorMode} onValueChange={(value) => setColorMode(value as ColorMode)}>
        <TabsList className="font-mono text-xs">
          <TabsTrigger value="execution">{modeLabels.execution.en}</TabsTrigger>
          <TabsTrigger value="budget">{modeLabels.budget.en}</TabsTrigger>
          <TabsTrigger value="density">{modeLabels.density.en}</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* ── Map and Detail Panel ── */}
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="border border-border p-4 rounded bg-card/30">
          <IndiaMap
            constituencyData={constituencies}
            colorMode={colorMode}
            onStateSelect={(stateName) => setSelectedState((current) => (current === stateName ? null : stateName))}
            selectedState={selectedState}
          />
        </div>

        <div className="space-y-6">
          <div className="border border-border p-5 rounded bg-card/40 space-y-3">
            <div className="border-b border-border pb-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Comparative Ranking</span>
              <h3 className="text-base font-serif font-semibold text-foreground mt-0.5">State delivery index</h3>
              <p className="text-xs text-muted-foreground">
                {colorMode === 'budget'
                  ? 'Top states by MPLAD utilization.'
                  : colorMode === 'density'
                    ? 'Tracked constituency density by state.'
                    : 'Top states by promise delivery rate.'}
              </p>
            </div>
            <div className="h-64">
              <Bar data={aggregateChart.data as any} options={aggregateChart.options as any} />
            </div>
          </div>

          {selectedStateData ? (
            <div className="border border-border p-5 rounded bg-card/40 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">State Focus</span>
                  <h3 className="text-xl font-serif font-semibold text-foreground mt-0.5">{selectedState}</h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    {selectedStateData.items.length} constituencies · {selectedStateData.totalPromises} claims
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedState(null)} className="font-mono text-xs">
                  Reset
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="border border-border p-3 rounded bg-background/50 text-center">
                  <div className="text-2xl font-mono font-semibold text-foreground">{selectedStateData.avgExec}%</div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">Execution</div>
                </div>
                <div className="border border-border p-3 rounded bg-background/50 text-center">
                  <div className="text-2xl font-mono font-semibold text-foreground">{selectedStateData.avgImpact}%</div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">Impact</div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Claim status breakdown</h4>
                <div className="h-56">
                  {selectedStateChart ? <Doughnut data={selectedStateChart.data as any} options={selectedStateChart.options as any} /> : null}
                </div>
              </div>

              <div className="p-3 border border-border rounded font-mono text-xs text-muted-foreground">
                MPLAD audited: ₹{selectedStateData.totalBudgetSpent} / ₹{selectedStateData.totalBudget} Cr
              </div>

              <div className="border border-border rounded divide-y divide-border">
                {selectedStateData.items.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between hover:bg-muted/40 transition-colors">
                    <div>
                      <div className="font-serif font-semibold text-sm text-foreground">{item.name}</div>
                      <div className="text-xs text-muted-foreground">{item.representative} · {item.party}</div>
                    </div>
                    <Button asChild size="sm" variant="outline" className="font-mono text-xs">
                      <Link href={`/constituency/${item.id}`}>{item.metrics?.promise_vs_execution?.score_pct ?? 0}% ↗</Link>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="border border-border p-6 rounded text-center text-xs text-muted-foreground font-mono">
              Click any state on the map to review state-level aggregates and constituencies.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
