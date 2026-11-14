import { getConstituencies } from '@/lib/db';
import ConstituencyDashboard from '@/components/ConstituencyDashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const revalidate = 300; // Cache for 5 minutes

export default async function Home() {
  const constituencies = await getConstituencies();

  // Convert Mongoose documents (if any) to plain objects to avoid serialization issues
  const plainConstituencies = JSON.parse(JSON.stringify(constituencies));

  return (
    <div className="container mx-auto space-y-10 py-8">
      {/* Editorial Header Section */}
      <section className="border-b border-border pb-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant="outline" className="text-xs uppercase tracking-wider font-mono">
            Smart India Movement
          </Badge>
          <Badge variant="secondary" className="text-xs uppercase tracking-wider font-mono">
            Parent initiative
          </Badge>
          <span className="text-xs text-muted-foreground font-mono ml-auto">
            Updated: 15 Jul 2026
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground font-mono">
              Editorial evidence desk · Index
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-semibold tracking-tight text-foreground leading-[1.15]">
              Public records, source by source, without the dashboard clutter.
            </h1>
            <p className="max-w-2xl text-base text-muted-foreground leading-relaxed">
              Know Your Leaders is a civic transparency product under Smart India Movement for source-linked constituency records, evidence, and public accountability.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/methodology">Read methodology</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <a href="https://smart-india-movement.vercel.app/" target="_blank" rel="noreferrer">
                  Visit Smart India Movement ↗
                </a>
              </Button>
            </div>
          </div>

          {/* Quick Scope Overview */}
          <div className="border border-border p-5 rounded-md bg-card/50 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono">Scope of audit</p>
                <h2 className="text-sm font-semibold text-foreground mt-0.5">Evidence-first views</h2>
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                Live 12 seats
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 border border-border/70 rounded bg-background/50">
                <div className="text-muted-foreground font-mono uppercase text-[10px]">01 Search</div>
                <div className="mt-0.5 font-medium text-foreground">Find a constituency fast</div>
              </div>
              <div className="p-2.5 border border-border/70 rounded bg-background/50">
                <div className="text-muted-foreground font-mono uppercase text-[10px]">02 Evidence</div>
                <div className="mt-0.5 font-medium text-foreground">Open source-backed records</div>
              </div>
              <div className="p-2.5 border border-border/70 rounded bg-background/50">
                <div className="text-muted-foreground font-mono uppercase text-[10px]">03 Compare</div>
                <div className="mt-0.5 font-medium text-foreground">Track delivery side by side</div>
              </div>
              <div className="p-2.5 border border-border/70 rounded bg-background/50">
                <div className="text-muted-foreground font-mono uppercase text-[10px]">04 Method</div>
                <div className="mt-0.5 font-medium text-foreground">See how claims are verified</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Dashboard & Reading Room */}
      <ConstituencyDashboard initialData={plainConstituencies} />
    </div>
  );
}
