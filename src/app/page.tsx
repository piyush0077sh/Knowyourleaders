import { getConstituencies } from '@/lib/db';
import ConstituencyDashboard from '@/components/ConstituencyDashboard';
import Link from 'next/link';

export const revalidate = 300; // Cache for 5 minutes

export default async function Home() {
  const constituencies = await getConstituencies();

  // Convert Mongoose documents (if any) to plain objects to avoid serialization issues
  const plainConstituencies = JSON.parse(JSON.stringify(constituencies));

  return (
    <div className="container mx-auto space-y-12 py-10 max-w-6xl">
      {/* ── Editorial Masthead (Clean, Confident, Zero Clutter) ── */}
      <section className="space-y-6">
        {/* Publication Kicker */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground tracking-widest uppercase">
              Know Your Leaders
            </span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground uppercase tracking-wider">
              Smart India Movement
            </span>
          </div>
          <div className="flex items-center gap-4 text-muted-foreground">
            <span>Audit Standard v1.1</span>
            <span>·</span>
            <span>Last Updated: 15 Jul 2026</span>
          </div>
        </div>

        {/* Lead Headline & Deck */}
        <div className="max-w-4xl space-y-4 pt-2">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold tracking-tight text-foreground leading-[1.12]">
            Public records, source by source, without the dashboard clutter.
          </h1>
          <p className="max-w-2xl text-lg sm:text-xl text-muted-foreground leading-relaxed font-sans">
            A civic transparency index tracking constituency-level promises, Parliamentary Hansards, and MPLAD fund allocations against statutory records.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-sm">
            <Link
              href="/methodology"
              className="font-medium text-foreground hover:text-primary underline underline-offset-4 decoration-border hover:decoration-foreground transition-colors"
            >
              Read our audit methodology →
            </Link>
            <span className="text-muted-foreground">·</span>
            <a
              href="https://smart-india-movement.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Smart India Movement ↗
            </a>
            <span className="text-muted-foreground">·</span>
            <Link
              href="/explore"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Interactive Map Atlas ↗
            </Link>
          </div>
        </div>
      </section>

      {/* ── Main Dashboard & Index ── */}
      <ConstituencyDashboard initialData={plainConstituencies} />
    </div>
  );
}
