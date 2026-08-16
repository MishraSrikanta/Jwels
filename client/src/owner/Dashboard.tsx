/**
 * Owner dashboard: stock → sales → profit → billing → customers.
 *
 * Profit and GST tiles are entitlement-gated (`dashboard.profit`,
 * `dashboard.gst_summary`); the server omits them from the payload entirely
 * when they are not granted, so this file just renders what it is given.
 */
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertTriangle, ArrowUpRight, Package, Receipt, TrendingDown, TrendingUp, Users } from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useAsync, useCountUp } from '../lib/hooks';
import { money, moneyShort, number, relative, percent } from '../lib/format';
import { useAuth } from '../lib/auth';
import { Badge, Button, EmptyState, Skeleton, StockBadge } from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';

const CATEGORY_COLOR: Record<string, string> = {
  gold: '#b8912f',
  silver: '#8c99a7',
  diamond: '#5b8fd0',
  platinum: '#7d8b95',
};

export default function Dashboard() {
  const { business, can } = useAuth();
  const { data, loading } = useAsync<any>(() => api.get('/reports/dashboard'), []);

  const t = data?.tiles;

  return (
    <>
      <PageHeader
        title={`Good ${greeting()}, ${business?.ownerName?.split(' ')[0] ?? 'there'}`}
        subtitle={`${business?.name} · ${data ? relative(data.generatedAt) : 'loading'}`}
        actions={
          <>
            {can('module.billing') && (
              <Link to="/app/pos"><Button icon={<Receipt size={15} />}>New sale</Button></Link>
            )}
            <Link to="/app/products"><Button variant="secondary" icon={<Package size={15} />}>Add piece</Button></Link>
          </>
        }
      />

      <PageBody className="space-y-6">
        {/* ------------------------------------------------------------ tiles */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)
          ) : (
            <>
              <Tile label="Today's sales" value={t.todaySales} money accent
                foot={`${t.todayOrders} order${t.todayOrders === 1 ? '' : 's'} today`} />
              <Tile label="This month" value={t.monthSales} money
                foot={t.monthGrowth == null
                  ? 'No prior month to compare'
                  : `${t.monthGrowth >= 0 ? '+' : ''}${percent(t.monthGrowth)} vs last month`}
                trend={t.monthGrowth} />
              {can('dashboard.profit') && (
                <Tile label="Month profit" value={t.monthProfit} money
                  foot={`Discounts given ${moneyShort(t.monthDiscount)}`} />
              )}
              {can('dashboard.gst_summary') && (
                <Tile label="GST collected" value={t.monthGst} money foot="Current month, all slabs" />
              )}
              <Tile label="Products" value={t.totalProducts} foot={`${number(t.stockUnits)} units on hand`} />
              <Tile label="Low stock" value={t.lowStock} tone={t.lowStock > 0 ? 'warning' : undefined}
                foot="At or below minimum level" />
              <Tile label="Out of stock" value={t.outOfStock} tone={t.outOfStock > 0 ? 'critical' : undefined}
                foot="Needs replenishment" />
              <Tile label="Average order" value={t.averageOrderValue} money foot={`${t.customers} customers on file`} />
            </>
          )}
        </div>

        {/* ------------------------------------------------------ charts row */}
        <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
          <Panel title="Revenue" subtitle="Last 30 days">
            {loading ? <Skeleton className="h-[280px]" /> : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={data.series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--c-accent))" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="rgb(var(--c-accent))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgb(var(--c-line))" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false}
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }} interval={4} />
                  <YAxis tickLine={false} axisLine={false} width={62}
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }}
                    tickFormatter={(v) => moneyShort(v)} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--c-line))' }} />
                  <Area type="monotone" dataKey="revenue" stroke="rgb(var(--c-accent))" strokeWidth={1.6}
                    fill="url(#rev)" dot={false} activeDot={{ r: 3.5 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Panel>

          <Panel title="By collection" subtitle="This month">
            {loading ? <Skeleton className="h-[280px]" /> : data.categoryTotals.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.categoryTotals} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="rgb(var(--c-line))" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="category" tickLine={false} axisLine={false}
                    tick={{ fontSize: 11, fill: 'rgb(var(--c-muted))' }}
                    tickFormatter={(v: string) => v.charAt(0).toUpperCase() + v.slice(1)} />
                  <YAxis tickLine={false} axisLine={false} width={62}
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }} tickFormatter={(v) => moneyShort(v)} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--c-raised))' }} />
                  <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={54}>
                    {data.categoryTotals.map((d: any) => (
                      <Cell key={d.category} fill={CATEGORY_COLOR[d.category] ?? 'rgb(var(--c-accent))'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No sales yet this month" body="Category performance will appear once you bill your first piece." />
            )}
          </Panel>
        </div>

        {/* -------------------------------------------------- orders + alerts */}
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Panel
            title="Recent sales"
            action={<Link to="/app/invoices" className="text-[0.76rem] uppercase tracking-[0.14em] text-accent">View all</Link>}
          >
            {loading ? <Skeleton className="h-56" /> : data.recentOrders.length ? (
              <ul className="divide-y divide-line">
                {data.recentOrders.map((o: any) => (
                  <li key={o.id} className="flex items-center gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.88rem] text-ink">{o.customerName}</p>
                      <p className="text-[0.72rem] text-faint">
                        {o.invoiceNumber ?? o.orderNumber} · {o.items} item{o.items === 1 ? '' : 's'} · {relative(o.placedAt)}
                      </p>
                    </div>
                    {o.status === 'cancelled'
                      ? <Badge tone="critical">Cancelled</Badge>
                      : <span className="num text-[0.92rem] font-medium text-ink">{money(o.grandTotal)}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No sales recorded yet" body="Your first invoice will appear here the moment it is raised."
                action={<Link to="/app/pos"><Button size="sm">Open the counter</Button></Link>} />
            )}
          </Panel>

          <Panel
            title="Stock alerts"
            action={<Link to="/app/inventory" className="text-[0.76rem] uppercase tracking-[0.14em] text-accent">Inventory</Link>}
          >
            {loading ? <Skeleton className="h-56" /> : data.alerts.length ? (
              <ul className="divide-y divide-line">
                {data.alerts.map((a: any) => (
                  <li key={a.productId} className="flex items-center gap-3 py-3">
                    {a.image
                      ? <img src={a.image} alt="" className="h-10 w-10 rounded object-cover" />
                      : <span className="grid h-10 w-10 place-items-center rounded bg-raised"><Package size={15} className="text-faint" /></span>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.85rem] text-ink">{a.name}</p>
                      <p className="text-[0.72rem] text-faint">
                        {a.sku} · {a.available} left (min {a.minStockLevel})
                      </p>
                    </div>
                    <StockBadge status={a.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <Badge tone="positive" dot>All stocked</Badge>
                <p className="text-[0.85rem] text-muted">Every line is above its minimum level.</p>
              </div>
            )}
          </Panel>
        </div>

        {/* -------------------------------------------------------- rate card */}
        {data?.rates && Object.keys(data.rates).length > 0 && (
          <Panel title="Today's metal rates" subtitle="Used for every live price calculation"
            action={<Link to="/app/settings?tab=rates" className="text-[0.76rem] uppercase tracking-[0.14em] text-accent">Update</Link>}>
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              {Object.entries(data.rates).flatMap(([material, table]: any) =>
                Object.entries(table).filter(([, v]: any) => v > 0).map(([purity, value]: any) => (
                  <div key={`${material}-${purity}`}>
                    <p className="font-ui text-micro uppercase tracking-[0.14em] text-faint">
                      {material} {purity}
                    </p>
                    <p className="num mt-1 font-ui tracking-tight text-[1.5rem] font-semibold text-ink">
                      {money(value)}<span className="text-[0.8rem] text-faint">/g</span>
                    </p>
                  </div>
                )))}
            </div>
          </Panel>
        )}
      </PageBody>
    </>
  );
}

/* ------------------------------------------------------------------- pieces */

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function Tile({
  label, value, money: isMoney, foot, tone, accent, trend,
}: {
  label: string; value: number; money?: boolean; foot?: string;
  tone?: 'warning' | 'critical'; accent?: boolean; trend?: number | null;
}) {
  const { ref, value: animated } = useCountUp(value ?? 0, 1100);

  return (
    <div
      ref={ref as any}
      className={clsx(
        'rounded-card border bg-surface p-5 transition-shadow duration-500 hover:shadow-soft',
        tone === 'critical' ? 'border-critical/30' : tone === 'warning' ? 'border-warning/30' : 'border-line',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-ui text-micro uppercase tracking-[0.14em] text-muted">{label}</p>
        {tone && <AlertTriangle size={14} className={tone === 'critical' ? 'text-critical' : 'text-warning'} />}
        {trend != null && (
          trend >= 0
            ? <TrendingUp size={14} className="text-positive" />
            : <TrendingDown size={14} className="text-critical" />
        )}
      </div>

      <p className={clsx(
        'num mt-3 font-ui tracking-tight text-[2rem] font-semibold leading-none',
        accent ? 'text-accent' : tone === 'critical' ? 'text-critical' : tone === 'warning' ? 'text-warning' : 'text-ink',
      )}>
        {isMoney ? money(animated) : number(Math.round(animated))}
      </p>

      {foot && <p className="mt-2 text-[0.74rem] leading-snug text-faint">{foot}</p>}
    </div>
  );
}

export function Panel({
  title, subtitle, action, children, className,
}: {
  title?: string; subtitle?: string; action?: React.ReactNode;
  children: React.ReactNode; className?: string;
}) {
  return (
    <section className={clsx('rounded-card border border-line bg-surface', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <div>
            {title && <h2 className="font-ui text-[0.82rem] font-medium uppercase tracking-[0.14em] text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[0.74rem] text-faint">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-card border border-line bg-surface px-3 py-2 shadow-lift">
      <p className="mb-1 font-ui text-[0.7rem] uppercase tracking-[0.12em] text-faint">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="num text-[0.85rem] text-ink">
          <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: entry.color ?? entry.fill }} />
          {typeof entry.value === 'number' && entry.value > 999 ? money(entry.value) : number(entry.value)}
        </p>
      ))}
    </div>
  );
}
