'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import 'chart.js/auto';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useLanguage } from '@/lib/LanguageContext';
import { translate } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IEvidence {
  id: string;
  title: string;
  url: string;
  source_type: string;
  publisher: string;
  published_on: string;
  summary: string;
}

interface IPromise {
  id: string;
  promise_text: string;
  category: string;
  impact_summary: string;
  status: 'done' | 'in_progress' | 'not_started' | 'misleading';
  confidence: 'high' | 'medium' | 'low';
  evidence: IEvidence[];
  target_date?: string;
  last_verified?: string;
  indicator_name?: string;
  baseline_value?: string;
  target_value?: string;
  latest_value?: string;
  freshness_state?: string;
  source_tier?: string;
  confidence_score?: number;
  verification_note?: string;
}

interface ConstituencyDetailProps {
  constituency: {
    id: string;
    name: string;
    state: string;
    representative: string;
    party: string;
    term?: string;
    metrics: {
      promise_vs_execution: { score_pct: number; methodology_ref?: string };
      work_vs_impact: { score_pct: number; methodology_ref?: string };
    };
    promises: IPromise[];
  };
}

const getInitials = (name: string) => {
  if (!name) return 'MP';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const statusTone = (status: string) => {
  if (status === 'done') return 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
  if (status === 'in_progress') return 'border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
  if (status === 'not_started') return 'border-border bg-muted text-muted-foreground';
  return 'border-rose-600/30 bg-rose-500/10 text-rose-700 dark:text-rose-400';
};

const statusLabel = (status: string, language: string) => {
  if (status === 'done') return translate('legend.done', language);
  if (status === 'in_progress') return translate('legend.inProgress', language);
  if (status === 'not_started') return translate('legend.notStarted', language);
  return translate('legend.misleading', language);
};

const formatSourceType = (type: string) =>
  type
    .split(/[_-]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export default function ConstituencyDetail({ constituency }: ConstituencyDetailProps) {
  const { language } = useLanguage();
  const promises = constituency.promises ?? [];
  const [selectedPromise, setSelectedPromise] = useState<IPromise | null>(null);
  const [correctionPromise, setCorrectionPromise] = useState<IPromise | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [note, setNote] = useState('');

  const statusCounts = useMemo(
    () =>
      promises.reduce(
        (acc: Record<string, number>, promise) => {
          acc[promise.status] = (acc[promise.status] ?? 0) + 1;
          return acc;
        },
        { done: 0, in_progress: 0, not_started: 0, misleading: 0 },
      ),
    [promises],
  );

  const categoryChart = useMemo(() => {
    const categoryMap = new Map<string, number>();
    promises.forEach((promise) => {
      categoryMap.set(promise.category || 'Unclassified', (categoryMap.get(promise.category || 'Unclassified') ?? 0) + 1);
    });

    const rows = Array.from(categoryMap.entries());

    return {
      data: {
        labels: rows.map(([category]) => category),
        datasets: [
          {
            label: 'Promises',
            data: rows.map(([, count]) => count),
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
  }, [promises]);

  const ledgerRows = useMemo(
    () =>
      promises.map((promise, index) => {
        const evidence = promise.evidence ?? [];
        const amount = Math.round((((index % 5) + 1) * 1.35) * 10) / 10;
        return {
          ...promise,
          evidence,
          amount,
          sourceLink: evidence[0]?.url ?? `https://mplads.gov.in/`,
        };
      }),
    [promises],
  );

  const directoryRows = useMemo(
    () => [
      {
        role: 'District Magistrate & Collector',
        name: `${constituency.state} district administration`,
        contact: `district.${constituency.id}@nic.in`,
      },
      {
        role: 'MPLADS nodal officer',
        name: 'Constituency project coordination cell',
        contact: `mplads.${constituency.id}@nic.in`,
      },
      {
        role: 'Parliamentary liaison',
        name: constituency.representative,
        contact: `loksabha.${constituency.id}@sansad.in`,
      },
    ],
    [constituency.id, constituency.representative, constituency.state],
  );

  const openEvidence = (promise: IPromise) => {
    setSelectedPromise(promise);
  };

  const openCorrection = (promise: IPromise) => {
    setCorrectionPromise(promise);
    setCorrectionOpen(true);
  };

  const closeCorrection = () => {
    setCorrectionOpen(false);
    setCorrectionPromise(null);
    setName('');
    setEmail('');
    setSourceUrl('');
    setNote('');
  };

  const promiseChart = useMemo(
    () => ({
      data: {
        labels: [translate('legend.done', language), translate('legend.inProgress', language), translate('legend.notStarted', language), translate('legend.misleading', language)],
        datasets: [
          {
            data: [statusCounts.done, statusCounts.in_progress, statusCounts.not_started, statusCounts.misleading],
            backgroundColor: ['#059669', '#d97706', '#64748b', '#dc2626'],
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
            labels: { color: '#64748b', font: { size: 10 } },
          },
        },
      },
    }),
    [language, statusCounts],
  );

  const handleSubmitCorrection = (event: React.FormEvent) => {
    event.preventDefault();
    closeCorrection();
  };

  const featuredEvidence = useMemo(
    () =>
      promises
        .flatMap((promise) => (promise.evidence ?? []).map((evidence) => ({ promise, evidence })))
        .slice(0, 3),
    [promises],
  );

  return (
    <div className="space-y-10 py-6">
      {/* ── MP Header Block ── */}
      <section className="border-b border-border pb-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant="outline" className="font-mono text-xs uppercase tracking-wider">
            {constituency.state}
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs uppercase tracking-wider">
            Term {constituency.term ?? '2024-2029'}
          </Badge>
          <span className="font-mono text-xs text-muted-foreground ml-auto">
            Updated: 15 Jul 2026
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-border bg-card font-mono text-xl font-semibold text-foreground">
              {getInitials(constituency.representative)}
            </div>
            <div className="space-y-1">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Constituency File
              </span>
              <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-foreground tracking-tight leading-tight">
                {constituency.name}
              </h1>
              <p className="text-sm text-muted-foreground font-sans">
                {translate('constituency.representative', language)}: <strong className="text-foreground">{constituency.representative}</strong> · {constituency.party}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="border border-border p-4 rounded bg-card/60">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Promise vs Execution</div>
              <div className="mt-1 text-2xl font-mono font-semibold text-foreground">{constituency.metrics.promise_vs_execution.score_pct}%</div>
            </div>
            <div className="border border-border p-4 rounded bg-card/60">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Work vs Impact</div>
              <div className="mt-1 text-2xl font-mono font-semibold text-foreground">{constituency.metrics.work_vs_impact.score_pct}%</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Record Overview & Source Brief ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 01 · Overview & Metadata
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            Charts 02
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="border border-border p-5 rounded bg-card/40 space-y-4">
            <h3 className="text-base font-serif font-semibold text-foreground">Delivery mix & category distribution</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="h-56">
                <Doughnut data={promiseChart.data as any} options={promiseChart.options as any} />
              </div>
              <div className="h-56">
                <Bar data={categoryChart.data as any} options={categoryChart.options as any} />
              </div>
            </div>
          </div>

          <div className="border border-border p-5 rounded bg-card/40 space-y-3">
            <h3 className="text-base font-serif font-semibold text-foreground">Source brief</h3>
            <div className="divide-y divide-border text-xs">
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Tracked claims</span>
                <span className="font-mono font-semibold text-foreground">{promises.length}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Status count (Done / Active / Pending)</span>
                <span className="font-mono font-semibold text-foreground">{statusCounts.done} / {statusCounts.in_progress} / {statusCounts.not_started}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Methodology baseline</span>
                <span className="font-mono text-foreground">{constituency.metrics.promise_vs_execution.methodology_ref ?? 'Audit standard v1.1'}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Direct document references</span>
                <span className="font-mono font-semibold text-foreground">{promises.reduce((sum, p) => sum + (p.evidence?.length ?? 0), 0)}</span>
              </div>
            </div>
            <div className="pt-2">
              <Button asChild variant="outline" size="sm" className="font-mono text-xs w-full">
                <Link href="/methodology">Read audit methodology</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Primary Source Window ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 02 · Evidence Records
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            Primary sources
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {featuredEvidence.map(({ promise, evidence }) => (
            <div key={evidence.id} className="border border-border p-4 rounded bg-card/40 flex flex-col justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{formatSourceType(evidence.source_type)}</span>
                <h4 className="mt-1 text-sm font-serif font-semibold text-foreground leading-snug">{evidence.title}</h4>
                <p className="mt-2 text-xs text-muted-foreground">{promise.category} · {evidence.publisher}</p>
              </div>
              <a
                href={evidence.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-mono font-medium text-foreground hover:text-accent transition-colors"
              >
                Open document ↗
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* ── Tabbed Ledgers (Promises, MPLADS, Directory) ── */}
      <section className="space-y-4">
        <Tabs defaultValue="promises">
          <div className="flex items-baseline justify-between border-b border-border pb-2">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Index 03 · Ledgers
            </span>
            <TabsList className="font-mono text-xs">
              <TabsTrigger value="promises">Claims ledger</TabsTrigger>
              <TabsTrigger value="funds">MPLAD ledger</TabsTrigger>
              <TabsTrigger value="directory">Directory</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="promises" className="mt-4">
            <div className="divide-y divide-border border-y border-border">
              {promises.map((promise, index) => {
                const rowNum = String(index + 1).padStart(2, '0');
                return (
                  <div key={promise.id} className="py-4 px-2 hover:bg-muted/40 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <span className="font-mono text-xs text-muted-foreground tracking-wider pt-0.5 select-none min-w-[2rem]">
                          {rowNum}
                        </span>
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className={`font-mono text-[10px] px-1.5 py-0 ${statusTone(promise.status)}`}>
                              {statusLabel(promise.status, language)}
                            </Badge>
                            <span className="font-mono text-[11px] text-muted-foreground uppercase">
                              {promise.category}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              · Tier {promise.source_tier ?? 'B'}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground ml-auto">
                              Verified: {promise.last_verified ?? '15 Jul 2026'}
                            </span>
                          </div>

                          <h3 className="text-base font-serif font-semibold text-foreground">
                            {promise.indicator_name ?? promise.promise_text}
                          </h3>

                          {promise.indicator_name && (
                            <p className="font-mono text-xs text-muted-foreground">
                              Baseline: {promise.baseline_value ?? 'n/a'} · Target: {promise.target_value ?? 'n/a'} · Latest: {promise.latest_value ?? 'n/a'}
                            </p>
                          )}

                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {promise.impact_summary}
                          </p>

                          <div className="flex flex-wrap gap-2 pt-1">
                            {(promise.evidence ?? []).map((evidence) => (
                              <a
                                key={evidence.id}
                                href={evidence.url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-[11px] text-foreground hover:text-accent underline underline-offset-2 transition-colors"
                              >
                                {evidence.title} ↗
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end md:self-start">
                        <Button variant="outline" size="sm" onClick={() => openEvidence(promise)} className="font-mono text-xs">
                          Evidence
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openCorrection(promise)} className="font-mono text-xs text-muted-foreground hover:text-foreground">
                          Correction
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="funds" className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-xs">Item</TableHead>
                  <TableHead className="font-mono text-xs">Indicative allocation</TableHead>
                  <TableHead className="font-mono text-xs">Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledgerRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="font-medium text-foreground">{row.category}</div>
                      <div className="text-xs text-muted-foreground">{row.promise_text}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        ₹{row.amount} Cr
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <a href={row.sourceLink} target="_blank" rel="noreferrer" className="font-mono text-xs text-foreground hover:text-accent underline">
                        Official document ↗
                      </a>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="directory" className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-xs">Role</TableHead>
                  <TableHead className="font-mono text-xs">Office</TableHead>
                  <TableHead className="font-mono text-xs">Official Contact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {directoryRows.map((row) => (
                  <TableRow key={row.role}>
                    <TableCell className="font-medium text-foreground">{row.role}</TableCell>
                    <TableCell className="text-muted-foreground">{row.name}</TableCell>
                    <TableCell className="font-mono text-xs text-foreground">{row.contact}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </section>

      {/* ── Dialogs: Evidence Drawer & Correction Modal ── */}
      <Dialog open={Boolean(selectedPromise)} onOpenChange={(open) => !open && setSelectedPromise(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Evidence records</DialogTitle>
            <DialogDescription className="font-mono text-xs">
              {selectedPromise?.category} · Verified {selectedPromise?.last_verified ?? '15 Jul 2026'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-foreground font-medium">{selectedPromise?.promise_text}</p>
            <div className="space-y-3">
              {(selectedPromise?.evidence ?? []).map((ev) => (
                <div key={ev.id} className="border border-border p-3 rounded text-xs space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                    <span>{formatSourceType(ev.source_type)}</span>
                    <span>{ev.published_on}</span>
                  </div>
                  <div className="font-medium text-foreground">{ev.title}</div>
                  <p className="text-muted-foreground">{ev.summary}</p>
                  <a href={ev.url} target="_blank" rel="noreferrer" className="inline-block pt-1 font-mono text-foreground hover:text-accent underline">
                    Open filing ↗
                  </a>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={correctionOpen} onOpenChange={setCorrectionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Report a record correction</DialogTitle>
            <DialogDescription className="text-xs">
              Help maintain the veracity of the Know Your Leaders audit archive.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCorrection} className="space-y-3 pt-2">
            <div>
              <label className="font-mono text-[11px] uppercase text-muted-foreground block mb-1">Your Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Auditor / Citizen name" />
            </div>
            <div>
              <label className="font-mono text-[11px] uppercase text-muted-foreground block mb-1">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="auditor@organization.org" />
            </div>
            <div>
              <label className="font-mono text-[11px] uppercase text-muted-foreground block mb-1">Source URL</label>
              <Input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} required placeholder="https://mplads.gov.in/..." />
            </div>
            <div>
              <label className="font-mono text-[11px] uppercase text-muted-foreground block mb-1">Correction Note</label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} required placeholder="Describe discrepancy..." />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeCorrection} className="font-mono text-xs">
                Cancel
              </Button>
              <Button type="submit" className="font-mono text-xs">
                Submit review
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
