'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import 'chart.js/auto';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useLanguage } from '@/lib/LanguageContext';
import { translate } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ConstituencyDashboardProps {
  initialData: any[];
}

const statusOrder = ['done', 'in_progress', 'not_started', 'misleading'] as const;

const statusLabel = (status: string, language: string) => {
  if (status === 'done') return translate('legend.done', language);
  if (status === 'in_progress') return translate('legend.inProgress', language);
  if (status === 'not_started') return translate('legend.notStarted', language);
  return translate('legend.misleading', language);
};

const formatParty = (party: string) => party || 'Independent';

const deriveExecution = (item: any) => Number(item?.metrics?.promise_vs_execution?.score_pct ?? 0);
const deriveImpact = (item: any) => Number(item?.metrics?.work_vs_impact?.score_pct ?? 0);

const mpladBudgetForSeat = 25;

export default function ConstituencyDashboard({ initialData }: ConstituencyDashboardProps) {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | (typeof statusOrder)[number]>('all');

  const constituencies = initialData ?? [];
  const states = useMemo(
    () => Array.from(new Set(constituencies.map((item) => item.state).filter(Boolean))).sort(),
    [constituencies],
  );

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return constituencies.filter((item) => {
      const matchesQuery =
        !query ||
        [item.name, item.representative, item.party, item.state]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesState = stateFilter === 'all' || item.state === stateFilter;

      const counts = (item.promises ?? []).reduce(
        (acc: Record<string, number>, promise: any) => {
          acc[promise.status] = (acc[promise.status] ?? 0) + 1;
          return acc;
        },
        {},
      );

      const matchesStatus = statusFilter === 'all' || (counts[statusFilter] ?? 0) > 0;

      return matchesQuery && matchesState && matchesStatus;
    });
  }, [constituencies, searchQuery, stateFilter, statusFilter]);

  const stats = useMemo(() => {
    const promiseCount = constituencies.reduce((sum, item) => sum + (item.promises?.length ?? 0), 0);
    const avgExecution = constituencies.length
      ? Math.round(constituencies.reduce((sum, item) => sum + deriveExecution(item), 0) / constituencies.length)
      : 0;
    const auditedFunds = Math.round(constituencies.length * mpladBudgetForSeat * 10) / 10;

    return { promiseCount, avgExecution, auditedFunds };
  }, [constituencies]);

  const categoryChart = useMemo(() => {
    const categoryMap = new Map<string, { done: number; total: number }>();

    constituencies.forEach((item) => {
      (item.promises ?? []).forEach((promise: any) => {
        const category = promise.category || 'Unclassified';
        const existing = categoryMap.get(category) ?? { done: 0, total: 0 };
        existing.total += 1;
        if (promise.status === 'done') existing.done += 1;
        categoryMap.set(category, existing);
      });
    });

    const rows = Array.from(categoryMap.entries())
      .map(([label, data]) => ({ label, value: data.total ? Math.round((data.done / data.total) * 100) : 0 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    return {
      data: {
        labels: rows.map((row) => row.label),
        datasets: [
          {
            label: 'Delivery rate %',
            data: rows.map((row) => row.value),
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
          x: { ticks: { color: '#64748b', font: { family: 'inherit', size: 11 } }, grid: { display: false } },
          y: { beginAtZero: true, max: 100, ticks: { color: '#64748b', font: { family: 'monospace', size: 11 } }, grid: { color: 'rgba(148, 163, 184, 0.15)' } },
        },
      },
    };
  }, [constituencies]);

  const partyChart = useMemo(() => {
    const partyMap = new Map<string, number[]>();

    constituencies.forEach((item) => {
      const party = formatParty(item.party);
      const values = partyMap.get(party) ?? [];
      values.push(deriveExecution(item));
      partyMap.set(party, values);
    });

    const rows = Array.from(partyMap.entries())
      .map(([label, values]) => ({ label, value: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) }))
      .sort((a, b) => b.value - a.value);

    return {
      data: {
        labels: rows.map((row) => row.label),
        datasets: [
          {
            label: 'Average execution %',
            data: rows.map((row) => row.value),
            backgroundColor: ['#1e3a8a', '#2563eb', '#0284c7', '#0d9488', '#64748b'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom' as const,
            labels: { color: '#64748b', font: { size: 11 } },
          },
        },
      },
    };
  }, [constituencies]);

  const promiseStatusTotals = useMemo(() => {
    return statusOrder.map((status) => ({
      label: statusLabel(status, language),
      value: constituencies.reduce(
        (sum, item) => sum + (item.promises ?? []).filter((promise: any) => promise.status === status).length,
        0,
      ),
      status,
    }));
  }, [constituencies, language]);

  const tableRows = filteredData.map((item) => {
    const promises = item.promises ?? [];
    const counts = promises.reduce(
      (acc: Record<string, number>, promise: any) => {
        acc[promise.status] = (acc[promise.status] ?? 0) + 1;
        return acc;
      },
      {},
    );

    const latestVerified = promises[0]?.last_verified ?? item.metrics?.promise_vs_execution?.methodology_ref ?? '15 Jul 2026';

    return {
      ...item,
      counts,
      latestVerified,
      promiseCount: promises.length,
    };
  });

  const resetFilters = () => {
    setSearchQuery('');
    setStateFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-12">
      {/* ── Section 01: Typographic Editorial Data Bar (The Economist / Reuters Style) ── */}
      <section>
        <div className="border-y border-border py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
            <div className="px-3 sm:px-6 py-2 first:pl-0">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Coverage
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-3xl font-semibold text-foreground tracking-tight">
                  {constituencies.length}
                </span>
                <span className="text-xs text-muted-foreground font-sans">seats monitored</span>
              </div>
            </div>

            <div className="px-3 sm:px-6 py-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Claims Mapped
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-3xl font-semibold text-foreground tracking-tight">
                  {stats.promiseCount}
                </span>
                <span className="text-xs text-muted-foreground font-sans">tracked promises</span>
              </div>
            </div>

            <div className="px-3 sm:px-6 py-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Avg Delivery
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-3xl font-semibold text-foreground tracking-tight">
                  {stats.avgExecution}%
                </span>
                <span className="text-xs text-muted-foreground font-sans">verified execution</span>
              </div>
            </div>

            <div className="px-3 sm:px-6 py-2 last:pr-0">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Funds Audited
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-3xl font-semibold text-foreground tracking-tight">
                  ₹{stats.auditedFunds} Cr
                </span>
                <span className="text-xs text-muted-foreground font-sans">MPLAD allocation</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 02: Clean Filter & Search Rule ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 01 · Search & Filter
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            {filteredData.length} of {constituencies.length} records matching
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr_1fr_auto]">
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={translate('search.placeholder', language)}
            className="font-sans text-sm"
          />

          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="font-sans text-sm">
              <SelectValue placeholder="All states" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              {states.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}>
            <SelectTrigger className="font-sans text-sm">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {statusOrder.map((status) => (
                <SelectItem key={status} value={status}>
                  {statusLabel(status, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={resetFilters} className="font-mono text-xs">
            Reset
          </Button>
        </div>
      </section>

      {/* ── Section 03: Editorial Analytics ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 02 · Analytics
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            Sectoral & Party Execution
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bar: Category delivery rates */}
          <div className="border border-border p-5 rounded-md bg-card space-y-3">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <div>
                <h3 className="text-base font-serif font-semibold text-foreground">Category delivery rates</h3>
                <p className="text-xs text-muted-foreground">Percentage of promises verified complete per category</p>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">Top 8</span>
            </div>
            <div className="h-64">
              <Bar data={categoryChart.data as any} options={categoryChart.options as any} />
            </div>
          </div>

          {/* Doughnut: Party execution summary + Progress bars */}
          <div className="border border-border p-5 rounded-md bg-card space-y-4">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <div>
                <h3 className="text-base font-serif font-semibold text-foreground">Party execution & status mix</h3>
                <p className="text-xs text-muted-foreground">Average delivery score by party and overall status breakdown</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <Doughnut data={partyChart.data as any} options={partyChart.options as any} />
              </div>
              <div className="space-y-3">
                {promiseStatusTotals.map((item) => (
                  <div key={item.status} className="text-xs space-y-1">
                    <div className="flex justify-between items-center text-muted-foreground font-mono text-[11px]">
                      <span>{item.label}</span>
                      <span className="font-semibold text-foreground">{item.value}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted overflow-hidden rounded-none">
                      <div
                        className="h-full bg-primary"
                        style={{
                          width: `${constituencies.length ? Math.min(100, Math.round((item.value / stats.promiseCount) * 100)) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 04: The Editorial Reading Room (Numbered Index Rows) ── */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-3">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground block">
              Index 03 · Public Register
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-foreground tracking-tight flex items-center gap-3 mt-1">
              Constituency Reading Room
              <span className="font-mono text-xs font-normal text-muted-foreground px-2 py-0.5 border border-border rounded">
                {tableRows.length} seats
              </span>
            </h2>
          </div>
          <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as any)}>
            <TabsList className="font-mono text-xs">
              <TabsTrigger value="all">All</TabsTrigger>
              {statusOrder.map((status) => (
                <TabsTrigger key={status} value={status}>
                  {statusLabel(status, language)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* The Clean Numbered Index Rows */}
        <div className="divide-y divide-border border-y border-border">
          {tableRows.map((item, index) => {
            const rowNum = String(index + 1).padStart(2, '0');
            return (
              <Link
                key={item.id}
                href={`/constituency/${item.id}`}
                className="group block py-4 px-2 hover:bg-muted/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Index number + title + metadata */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <span className="font-mono text-xs text-muted-foreground tracking-wider pt-1 select-none min-w-[2rem]">
                      {rowNum}
                    </span>
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-lg font-serif font-semibold text-foreground group-hover:text-primary transition-colors">
                          {item.name}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {item.representative}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px] px-1.5 py-0">
                          {formatParty(item.party)}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          {item.state}
                        </span>
                      </div>

                      {/* Subtitle / Metadata row */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-mono text-[11px]">Updated 15 Jul 2026</span>
                        <span>·</span>
                        <span className="font-mono text-[11px]">Type: Public Record</span>
                        <span>·</span>
                        <span className="font-mono text-[11px]">
                          Delivery: <strong className="font-semibold text-foreground">{deriveExecution(item)}%</strong>
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[11px]">
                          Impact: <strong className="font-semibold text-foreground">{deriveImpact(item)}%</strong>
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[11px]">
                          Claims: {item.promiseCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Status badge counts + subtle "Open →" arrow */}
                  <div className="flex items-center gap-4 self-end md:self-center pl-10 md:pl-0">
                    <div className="hidden sm:flex items-center gap-1.5">
                      {statusOrder.map((status) => (
                        <span
                          key={status}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground bg-background"
                        >
                          {statusLabel(status, language).slice(0, 3)}: {item.counts[status] ?? 0}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-foreground group-hover:text-primary transition-all min-h-[44px]">
                      Open record <span className="transition-transform group-hover:translate-x-1">→</span>
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {tableRows.length === 0 && (
          <div className="py-12 text-center text-sm text-muted-foreground border-y border-border">
            No records match the current search and filter combination.
          </div>
        )}
      </section>
    </div>
  );
}
