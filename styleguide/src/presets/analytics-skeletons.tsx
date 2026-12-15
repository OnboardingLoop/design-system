import { cn } from "@/lib/utils"
import { Card, CardSurface, CardHeader } from "@/components/base/card"
import { Skel } from "@/components/product/skeleton"

// ============================================================================
// ANALYTICS · skeleton loaders — shown for a beat whenever a new content view
// (Overview, a report, a dashboard, the Context Engine, Settings) loads in, so a
// view swap always reads as "loading → content" rather than a hard cut. Each
// skeleton reuses the REAL Card / CardSurface shells and fills them with
// shimmering placeholder blocks, so its footprint matches the content it stands
// in for. The block is the house skeleton primitive (components/product/skeleton.tsx).
// ============================================================================


/* a titled section header placeholder (matches SectionHeader placement="inline") */
function SkelHeader() {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-border px-1 pb-3">
      <Skel w={140} h={18} />
      <Skel w={180} h={12} className="hidden sm:block" />
    </div>
  )
}

/* a single insight / kpi card placeholder */
function SkelCard({ lines = 3, tall }: { lines?: number; tall?: boolean }) {
  return (
    <Card>
      <CardSurface className="gap-3 p-5">
        <Skel w={140} h={tall ? 40 : 30} />
        <div className="mt-1 flex flex-col gap-2">
          <Skel w="82%" h={13} />
          {Array.from({ length: lines }).map((_, i) => (
            <Skel key={i} w={i === lines - 1 ? "55%" : "100%"} h={11} />
          ))}
        </div>
      </CardSurface>
      <div className="flex items-center justify-between px-4 py-2">
        <Skel w={90} h={12} />
        <Skel w={48} h={16} />
      </div>
    </Card>
  )
}

/* Overview = Scorecard (the gauge + KPI grid) over the Portfolio table, so the
   skeleton mirrors that footprint: a 300px-min card grid, then a table shell. */
export function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <SkelHeader />
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
          {Array.from({ length: 9 }).map((_, i) => (
            <SkelCard key={i} lines={1} />
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <SkelHeader />
        <Card>
          <CardHeader title={<Skel w={110} h={14} />} action={<Skel w={60} h={12} />} />
          <CardSurface className="gap-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skel key={i} w="100%" h={18} />
            ))}
          </CardSurface>
        </Card>
      </section>
    </div>
  )
}

export function DashboardSkeleton() {
  const spans = [2, 2, 2, 4, 3, 3]
  return (
    <section className="flex flex-col gap-4">
      <div className="grid grid-cols-6 items-stretch gap-4">
        {spans.map((s, i) => (
          <Card key={i} style={{ gridColumn: `span ${s}` }} className="min-h-[200px]">
            <CardHeader className="pl-2" title={<Skel w={120} h={13} />} action={<Skel w={70} h={16} />} />
            <CardSurface className="grow gap-3 p-5">
              <Skel w="55%" h={26} />
              <Skel w="100%" h={90} className="mt-1" />
            </CardSurface>
          </Card>
        ))}
      </div>
    </section>
  )
}

export function ReportSkeleton() {
  return (
    <section className="flex flex-col gap-4">
      <SkelHeader />
      <Card>
        <CardSurface className="flex-row items-start gap-3 border-[color-mix(in_srgb,var(--primary)_18%,transparent)] bg-[var(--accent-tint)] p-4">
          <Skel w={20} h={20} className="rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skel w="90%" h={12} />
            <Skel w="70%" h={12} />
          </div>
        </CardSurface>
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className={cn(i === 0 && "sm:col-span-2")}>
            <CardHeader title={<Skel w={160} h={13} />} action={<Skel w={44} h={16} />} />
            <CardSurface className="gap-3 p-5">
              <Skel w="100%" h={i === 0 ? 150 : 110} />
              <Skel w="60%" h={11} />
            </CardSurface>
          </Card>
        ))}
      </div>
    </section>
  )
}

export function ContextSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {/* page header */}
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <Skel w={200} h={22} />
          <Skel w={360} h={13} />
        </div>
        <div className="flex items-center gap-2">
          <Skel w={140} h={34} />
          <Skel w={130} h={34} />
        </div>
      </div>
      {/* toolbar */}
      <Skel w="100%" h={40} />
      {/* two category groups */}
      {[0, 1].map((g) => (
        <div key={g} className="flex flex-col gap-3">
          <Skel w={150} h={16} />
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkelCard key={i} lines={2} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skel w={320} h={40} />
      <Card>
        <CardSurface className="gap-5 p-6">
          <div className="flex items-center gap-4">
            <Skel w={72} h={72} className="rounded-full" />
            <Skel w={140} h={34} />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skel w={100} h={12} />
                <Skel w="100%" h={38} />
              </div>
            ))}
          </div>
        </CardSurface>
      </Card>
    </div>
  )
}
