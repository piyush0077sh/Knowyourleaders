import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const metadata: Metadata = {
  title: 'Methodology | Know Your Leaders',
  description: 'Audit standards, source policy, verification SLA, and scoring formulas for Know Your Leaders.',
};

const sourceRows = [
  {
    source: 'MPLADS portal',
    purpose: 'Project sanctions, allocation totals, and fund utilization references.',
    cadence: 'Monthly / as published',
    evidence: 'Official scheme portal',
    href: 'https://mplads.gov.in/',
  },
  {
    source: 'Election Commission of India',
    purpose: 'Candidate, constituency, and election filing verification.',
    cadence: 'Election-cycle updates',
    evidence: 'Statutory filings and notifications',
    href: 'https://eci.gov.in/',
  },
  {
    source: 'Parliamentary Hansards and questions',
    purpose: 'Speech, promise, and question cross-checking.',
    cadence: 'Sitting-by-sitting',
    evidence: 'Lok Sabha / Rajya Sabha records',
    href: 'https://sansad.in/',
  },
  {
    source: 'Press Information Bureau',
    purpose: 'Official project launches, approvals, and milestones.',
    cadence: 'When released',
    evidence: 'Government press releases',
    href: 'https://pib.gov.in/',
  },
];

const tierRows = [
  {
    tier: 'Tier A',
    criteria: 'Primary official record with direct document link and timestamped confirmation.',
    confidence: 'High confidence, preferred for scoring.',
    refresh: 'Verified within 30 days.',
  },
  {
    tier: 'Tier B',
    criteria: 'Official record plus corroborating public reporting or secondary record.',
    confidence: 'Used when primary portal data is partial but traceable.',
    refresh: 'Verified within 45 days.',
  },
  {
    tier: 'Tier C',
    criteria: 'Public reporting only, pending official confirmation.',
    confidence: 'Displayed transparently, not used as a sole source for hard claims.',
    refresh: 'Verified within 60 days.',
  },
];

const scoringRows = [
  {
    metric: 'Promise vs Execution',
    formula: '(Delivered + 0.5 x In progress - 0.25 x Misleading) / total mapped promises',
    output: 'Normalized to a 0-100 score.',
  },
  {
    metric: 'Work vs Impact',
    formula: 'Execution score blended with evidence tier and outcome visibility',
    output: 'Weighted toward direct public impact.',
  },
  {
    metric: 'Audited MPLAD utilization',
    formula: 'Derived from constituency-level plan totals and verified spending references',
    output: 'Shown as a crore value with linked evidence.',
  },
];

export default function MethodologyPage() {
  return (
    <div className="container py-8 space-y-10">
      {/* ── Editorial Header ── */}
      <section className="border-b border-border pb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs uppercase tracking-wider">
            Smart India Movement
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs uppercase tracking-wider">
            Audit Documentation
          </Badge>
          <span className="font-mono text-xs text-muted-foreground ml-auto">
            Updated: 15 Jul 2026
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div className="space-y-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Index · Audit Standards
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold tracking-tight text-foreground">
              Data audit standards & source policy
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
              Know Your Leaders uses source-linked public records, a documented verification SLA, and transparent scoring rules.
              Every public claim is expected to resolve back to an official portal, statutory filing, or archived parliamentary record.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="outline" size="sm" className="font-mono text-xs">
                <Link href="/">← Return to register</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="font-mono text-xs text-muted-foreground hover:text-foreground">
                <a href="https://smart-india-movement.vercel.app/" target="_blank" rel="noreferrer">
                  Smart India Movement ↗
                </a>
              </Button>
            </div>
          </div>

          <div className="border border-border p-5 rounded bg-card/40 space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Verification SLA</span>
            <div className="divide-y divide-border text-xs">
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Published record review</span>
                <span className="font-mono text-foreground">Every 30 days</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Factual correction response</span>
                <span className="font-mono text-foreground">Within 48 hours</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Conflict resolution</span>
                <span className="font-mono text-foreground">Independent audit review</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 01: Sources ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 01 · Statutory Sources
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            4 official portals
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-mono text-xs">Source</TableHead>
              <TableHead className="font-mono text-xs">Purpose</TableHead>
              <TableHead className="font-mono text-xs">Cadence</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sourceRows.map((row) => (
              <TableRow key={row.source}>
                <TableCell className="font-medium text-foreground">
                  <a href={row.href} target="_blank" rel="noreferrer" className="hover:text-accent underline underline-offset-2">
                    {row.source} ↗
                  </a>
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">{row.purpose}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{row.cadence}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* ── Section 02: Confidence Tiers ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 02 · Evidence Confidence Tiers
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            Tiers A to C
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-mono text-xs">Tier</TableHead>
              <TableHead className="font-mono text-xs">Criteria</TableHead>
              <TableHead className="font-mono text-xs">Confidence Meaning</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tierRows.map((row) => (
              <TableRow key={row.tier}>
                <TableCell className="font-mono font-semibold text-foreground">{row.tier}</TableCell>
                <TableCell className="text-xs text-foreground">{row.criteria}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{row.confidence}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* ── Section 03: Formulas ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Index 03 · Scoring Formulas
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            Transparent metrics
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-mono text-xs">Metric</TableHead>
              <TableHead className="font-mono text-xs">Formula</TableHead>
              <TableHead className="font-mono text-xs">Interpretation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scoringRows.map((row) => (
              <TableRow key={row.metric}>
                <TableCell className="font-medium text-foreground">{row.metric}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{row.formula}</TableCell>
                <TableCell className="text-xs text-foreground">{row.output}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
