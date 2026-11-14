'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import 'chart.js/auto';
import { Bar } from 'react-chartjs-2';
import { useLanguage } from '@/lib/LanguageContext';
import { translate } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PromiseData {
  status: 'done' | 'in_progress' | 'not_started' | 'misleading';
}

interface Constituency {
  id: string;
  name: string;
  representative: string;
  party: string;
  state: string;
  metrics: {
    promise_vs_execution: { score_pct: number };
    work_vs_impact: { score_pct: number };
  };
  promises: PromiseData[];
}

interface ConstituencyCompareProps {
  constituencies: Constituency[];
}

const deriveBudget = (execScore: number) => {
  const total = 25;
  const spent = Math.round(Math.min(0.95, (execScore / 100) * 1.15) * total * 10) / 10;
  return { total, spent, remaining: Math.round((total - spent) * 10) / 10, pct: Math.round((spent / total) * 100) };
};

export default function ConstituencyCompare({ constituencies }: ConstituencyCompareProps) {
  const { language } = useLanguage();
  const [selectedIds, setSelectedIds] = useState<string[]>(
    constituencies.length >= 2 ? [constituencies[0].id, constituencies[1].id] : [],
  );

  const selectedItems = useMemo(
    () => selectedIds.map((id) => constituencies.find((item) => item.id === id)).filter(Boolean) as Constituency[],
    [selectedIds, constituencies],
  );

  const availableItems = useMemo(
    () => constituencies.filter((item) => !selectedIds.includes(item.id)),
    [constituencies, selectedIds],
  );

  const addConstituency = (value: string) => {
    if (!value) return;
    if (selectedIds.includes(value)) return;
    if (selectedIds.length >= 3) return;
    setSelectedIds((current) => [...current, value]);
  };

  const removeConstituency = (id: string) => {
    setSelectedIds((current) => current.filter((itemId) => itemId !== id));
  };

  const comparisonRows = selectedItems.map((item) => {
    const budget = deriveBudget(item.metrics.promise_vs_execution.score_pct);
    const counts = item.promises.reduce(
      (acc: Record<string, number>, promise) => {
        acc[promise.status] = (acc[promise.status] ?? 0) + 1;
        return acc;
      },
      { done: 0, in_progress: 0, not_started: 0, misleading: 0 },
    );

    return {
      ...item,
      budget,
      counts,
      promiseCount: item.promises.length,
    };
  });

  const executionChart = {
    data: {
      labels: comparisonRows.map((item) => item.name),
      datasets: [
        {
          label: 'Promise vs Execution',
          data: comparisonRows.map((item) => item.metrics.promise_vs_execution.score_pct),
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
        x: { ticks: { color: '#64748b', font: { size: 11 } }, grid: { display: false } },
        y: { beginAtZero: true, max: 100, ticks: { color: '#64748b', font: { family: 'monospace', size: 11 } }, grid: { color: 'rgba(148, 163, 184, 0.15)' } },
      },
    },
  };

  const impactChart = {
    data: {
      labels: comparisonRows.map((item) => item.name),
      datasets: [
        {
          label: 'Work vs Impact',
          data: comparisonRows.map((item) => item.metrics.work_vs_impact.score_pct),
          backgroundColor: '#2563eb',
          borderRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#64748b', font: { size: 11 } }, grid: { display: false } },
        y: { beginAtZero: true, max: 100, ticks: { color: '#64748b', font: { family: 'monospace', size: 11 } }, grid: { color: 'rgba(148, 163, 184, 0.15)' } },
      },
    },
  };

  const budgetChart = {
    data: {
      labels: comparisonRows.map((item) => item.name),
      datasets: [
        {
          label: 'MPLAD utilization %',
          data: comparisonRows.map((item) => item.budget.pct),
          backgroundColor: '#0284c7',
          borderRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#64748b', font: { size: 11 } }, grid: { display: false } },
        y: { beginAtZero: true, max: 100, ticks: { color: '#64748b', font: { family: 'monospace', size: 11 } }, grid: { color: 'rgba(148, 163, 184, 0.15)' } },
      },
    },
  };

  return (
    <div className="space-y-10 py-6">
      {/* ── Editorial Header ── */}
      <section className="border-b border-border pb-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant="outline" className="font-mono text-xs uppercase tracking-wider">
            Comparison Room
          </Badge>
          <span className="font-mono text-xs text-muted-foreground ml-auto">
            Updated: 15 Jul 2026
          </span>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Index · Side-by-side
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-foreground tracking-tight">
              Representative comparison sheet
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
              Compare promise execution, impact, and MPLAD utilization side by side using the same audit frame.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select value="" onValueChange={addConstituency}>
              <SelectTrigger className="w-64 font-sans text-xs">
                <SelectValue placeholder="Add constituency to compare" />
              </SelectTrigger>
              <SelectContent>
                {availableItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.representative})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button asChild variant="outline" size="sm" className="font-mono text-xs">
              <Link href="/methodology">Methodology</Link>
            </Button>
          </div>
        </div>
      </section>

      {selectedItems.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground border-y border-border">
          No constituencies selected. Use the selector above to compare records.
        </div>
      ) : (
        <>
          {/* ── Side by Side Cards ── */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Index 01 · Selected Profiles
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {selectedItems.length} selected
              </span>
            </div>

            <div className={`grid gap-4 ${selectedItems.length === 1 ? 'grid-cols-1 max-w-3xl' : selectedItems.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
              {comparisonRows.map((item) => (
                <div key={item.id} className="border border-border p-5 rounded bg-card/40 relative space-y-4">
                  {selectedItems.length > 1 && (
                    <button
                      onClick={() => removeConstituency(item.id)}
                      className="absolute right-4 top-4 text-xs font-mono text-muted-foreground hover:text-foreground p-1"
                      aria-label="Remove seat"
                    >
                      × Remove
                    </button>
                  )}
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{item.state}</span>
                    <h3 className="text-xl font-serif font-semibold text-foreground mt-0.5">{item.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.representative} · {item.party}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="border border-border p-2.5 rounded bg-background/50">
                      <div className="font-mono text-[10px] uppercase text-muted-foreground">Execution</div>
                      <div className="font-mono text-lg font-semibold text-foreground mt-0.5">{item.metrics.promise_vs_execution.score_pct}%</div>
                    </div>
                    <div className="border border-border p-2.5 rounded bg-background/50">
                      <div className="font-mono text-[10px] uppercase text-muted-foreground">Impact</div>
                      <div className="font-mono text-lg font-semibold text-foreground mt-0.5">{item.metrics.work_vs_impact.score_pct}%</div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 font-mono text-muted-foreground border-t border-border pt-3">
                    <div>MPLAD spent: ₹{item.budget.spent} / ₹{item.budget.total} Cr ({item.budget.pct}%)</div>
                    <div>Mapped claims: {item.promiseCount} (Done: {item.counts.done}, Active: {item.counts.in_progress})</div>
                  </div>

                  <Button asChild variant="outline" size="sm" className="w-full font-mono text-xs">
                    <Link href={`/constituency/${item.id}`}>Open full record ↗</Link>
                  </Button>
                </div>
              ))}
            </div>
          </section>

          {/* ── Comparative Visuals ── */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Index 02 · Comparative Visuals
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                Charts 03
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="border border-border p-4 rounded bg-card/40 space-y-2">
                <h4 className="text-sm font-serif font-semibold text-foreground">Delivery score %</h4>
                <div className="h-56">
                  <Bar data={executionChart.data} options={executionChart.options} />
                </div>
              </div>
              <div className="border border-border p-4 rounded bg-card/40 space-y-2">
                <h4 className="text-sm font-serif font-semibold text-foreground">Impact index %</h4>
                <div className="h-56">
                  <Bar data={impactChart.data} options={impactChart.options} />
                </div>
              </div>
              <div className="border border-border p-4 rounded bg-card/40 space-y-2">
                <h4 className="text-sm font-serif font-semibold text-foreground">MPLAD utilization %</h4>
                <div className="h-56">
                  <Bar data={budgetChart.data} options={budgetChart.options} />
                </div>
              </div>
            </div>
          </section>

          {/* ── Structured Comparison Table ── */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Index 03 · Metric Comparison Ledger
              </span>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-xs">Metric</TableHead>
                  {comparisonRows.map((item) => (
                    <TableHead key={item.id} className="font-mono text-xs">{item.name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Representative</TableCell>
                  {comparisonRows.map((item) => (
                    <TableCell key={item.id} className="text-sm text-foreground">{item.representative} ({item.party})</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Promise vs Execution</TableCell>
                  {comparisonRows.map((item) => (
                    <TableCell key={item.id} className="font-mono text-sm font-semibold">{item.metrics.promise_vs_execution.score_pct}%</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Work vs Impact</TableCell>
                  {comparisonRows.map((item) => (
                    <TableCell key={item.id} className="font-mono text-sm font-semibold">{item.metrics.work_vs_impact.score_pct}%</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">MPLAD fund spent</TableCell>
                  {comparisonRows.map((item) => (
                    <TableCell key={item.id} className="font-mono text-sm">₹{item.budget.spent} Cr ({item.budget.pct}%)</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Total claims tracked</TableCell>
                  {comparisonRows.map((item) => (
                    <TableCell key={item.id} className="font-mono text-sm">{item.promiseCount}</TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          </section>
        </>
      )}
    </div>
  );
}
