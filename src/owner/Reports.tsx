/** GST returns view and the sales/profit analytics module. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { date, money, moneyShort, number, percent, titleCase } from '../lib/format';
import { Badge, Button, EmptyState, FeatureLocked, Field, Input, Skeleton, Table, Td, Th } from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';
import { ChartTooltip, Panel } from './Dashboard';

const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const today = () => new Date().toISOString().slice(0, 10);

/* -------------------------------------------------------------------- GST */

export function GST() {
  const { business, can } = useAuth();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());

  const { data, loading, error } = useAsync<any>(() => api.get('/reports/gst', { from, to }), [from, to]);

  if (!can('module.gst')) {
    return <><PageHeader title="GST" /><FeatureLocked feature="The GST engine" /></>;
  }

  const s = data?.summary;
  const gst = business?.gst ?? {};

  const exportCsv = () => {
    if (!data?.invoices.length) return;
    const header = ['Invoice', 'Date', 'Customer', 'GSTIN', 'Place of supply', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'];
    const rows = data.invoices.map((i: any) => [
      i.invoiceNumber, i.issuedAt.slice(0, 10), i.customerName, i.gstin ?? '',
      i.placeOfSupply, i.taxable, i.cgst, i.sgst, i.igst, i.total,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c: any) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `gst-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="GST"
        subtitle={gst.registered ? `GSTIN ${gst.gstin} · ${gst.state} (${gst.stateCode})` : 'Not registered for GST'}
        actions={<Button variant="secondary" icon={<Download size={15} />} onClick={exportCsv} disabled={!data?.invoices.length}>Export CSV</Button>}
        meta={
          <div className="flex flex-wrap items-end gap-3">
            <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" /></Field>
            <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" /></Field>
          </div>
        }
      />

      <PageBody className="space-y-5">
        {error ? (
          <EmptyState title="Could not load GST data" body={(error as ApiError).message} />
        ) : loading ? (
          <Skeleton className="h-96" />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <Tile label="Invoices" value={number(s.invoices)} />
              <Tile label="Taxable value" value={money(s.taxable)} />
              <Tile label="CGST" value={money(s.cgst)} />
              <Tile label="SGST" value={money(s.sgst)} />
              <Tile label="IGST" value={money(s.igst)} />
              <Tile label="Total tax" value={money(s.totalTax)} accent />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Rate-wise summary" subtitle="As required for GSTR-1">
                <Table>
                  <thead><tr><Th>Rate</Th><Th align="right">Taxable</Th><Th align="right">CGST</Th><Th align="right">SGST</Th><Th align="right">IGST</Th></tr></thead>
                  <tbody>
                    {data.bySlab.map((slab: any) => (
                      <tr key={slab.rate}>
                        <Td><Badge tone="accent">{slab.rate}%</Badge></Td>
                        <Td align="right" className="num">{money(slab.taxable, true)}</Td>
                        <Td align="right" className="num">{money(slab.cgst, true)}</Td>
                        <Td align="right" className="num">{money(slab.sgst, true)}</Td>
                        <Td align="right" className="num">{money(slab.igst, true)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Panel>

              <Panel title="B2B vs B2C" subtitle="Split by customer GSTIN">
                <div className="space-y-4">
                  {[['B2B (registered)', data.b2b], ['B2C (unregistered)', data.b2c]].map(([label, d]: any) => (
                    <div key={label} className="rounded-card border border-line p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-[0.88rem] font-medium text-ink">{label}</p>
                        <Badge>{d.count} invoices</Badge>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-4">
                        <div>
                          <p className="font-ui text-micro uppercase tracking-[0.12em] text-faint">Taxable</p>
                          <p className="num mt-0.5 text-[1.05rem] text-ink">{money(d.taxable)}</p>
                        </div>
                        <div>
                          <p className="font-ui text-micro uppercase tracking-[0.12em] text-faint">Tax</p>
                          <p className="num mt-0.5 text-[1.05rem] text-accent">{money(d.tax)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>

            <Panel title="Invoice register" subtitle={`${date(from)} → ${date(to)}`}>
              {!data.invoices.length ? (
                <EmptyState title="No invoices in this period" body="Pick a wider date range, or raise a sale at the counter." />
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Invoice</Th><Th>Date</Th><Th>Customer</Th><Th>GSTIN</Th><Th>Place of supply</Th>
                      <Th align="right">Taxable</Th><Th align="right">CGST</Th><Th align="right">SGST</Th>
                      <Th align="right">IGST</Th><Th align="right">Total</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.invoices.map((i: any) => (
                      <tr key={i.id} className="transition-colors hover:bg-raised/40">
                        <Td><Link to={`/app/invoices/${i.id}`} className="font-mono text-[0.78rem] text-accent">{i.invoiceNumber}</Link></Td>
                        <Td className="whitespace-nowrap text-[0.8rem] text-muted">{date(i.issuedAt)}</Td>
                        <Td>{i.customerName}</Td>
                        <Td className="font-mono text-[0.72rem] text-muted">{i.gstin ?? '—'}</Td>
                        <Td className="text-[0.8rem] text-muted">{i.placeOfSupply}</Td>
                        <Td align="right" className="num">{money(i.taxable, true)}</Td>
                        <Td align="right" className="num text-muted">{money(i.cgst, true)}</Td>
                        <Td align="right" className="num text-muted">{money(i.sgst, true)}</Td>
                        <Td align="right" className="num text-muted">{money(i.igst, true)}</Td>
                        <Td align="right" className="num font-medium">{money(i.total)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Panel>
          </>
        )}
      </PageBody>
    </>
  );
}

/* ---------------------------------------------------------------- Reports */

const CATEGORY_COLOR: Record<string, string> = {
  gold: '#b8912f', silver: '#8c99a7', diamond: '#5b8fd0', platinum: '#7d8b95',
};

export function Reports() {
  const { can } = useAuth();
  const [from, setFrom] = useState(new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(today());

  const { data, loading, error } = useAsync<any>(() => api.get('/reports/sales', { from, to }), [from, to]);

  if (!can('module.reports_basic') && !can('module.reports_advanced')) {
    return <><PageHeader title="Reports" /><FeatureLocked feature="Reporting" /></>;
  }

  const t = data?.totals;
  const advanced = data?.advanced;

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={advanced ? 'Sales, margin and product performance' : 'Sales summary'}
        meta={
          <div className="flex flex-wrap items-end gap-3">
            <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" /></Field>
            <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" /></Field>
            {!advanced && (
              <p className="pb-2.5 text-[0.78rem] text-muted">
                Profit and margin analytics are on the Enterprise plan.
              </p>
            )}
          </div>
        }
      />

      <PageBody className="space-y-5">
        {error ? (
          <EmptyState title="Could not load reports" body={(error as ApiError).message} />
        ) : loading ? <Skeleton className="h-96" /> : !data.byDay.length ? (
          <EmptyState title="No sales in this period" body="Widen the date range, or start billing at the counter." />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <Tile label="Orders" value={number(t.orders)} />
              <Tile label="Revenue" value={money(t.revenue)} accent />
              {advanced && <Tile label="Taxable" value={money(t.taxable)} />}
              <Tile label="Tax collected" value={money(t.tax)} />
              {advanced && <Tile label="Profit" value={money(t.profit)} tone={t.profit < 0 ? 'critical' : undefined} />}
              {advanced && <Tile label="Margin" value={percent(t.margin)} />}
            </div>

            <Panel title="Revenue over time">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data.byDay} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--c-accent))" stopOpacity={0.26} />
                      <stop offset="100%" stopColor="rgb(var(--c-accent))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgb(var(--c-line))" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} interval="preserveStartEnd"
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} />
                  <YAxis tickLine={false} axisLine={false} width={64}
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }} tickFormatter={(v) => moneyShort(v)} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="rgb(var(--c-accent))" strokeWidth={1.6} fill="url(#rr)" dot={false} />
                  {advanced && <Line type="monotone" dataKey="profit" stroke="rgb(var(--c-positive))" strokeWidth={1.4} dot={false} />}
                </AreaChart>
              </ResponsiveContainer>
            </Panel>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="By collection">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.byCategory} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="rgb(var(--c-line))" strokeDasharray="2 4" vertical={false} />
                    <XAxis dataKey="category" tickLine={false} axisLine={false}
                      tick={{ fontSize: 11, fill: 'rgb(var(--c-muted))' }} />
                    <YAxis tickLine={false} axisLine={false} width={64}
                      tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }} tickFormatter={(v) => moneyShort(v)} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--c-raised))' }} />
                    <Bar dataKey="revenue" radius={[3, 3, 0, 0]} maxBarSize={60}>
                      {data.byCategory.map((d: any) => (
                        <Cell key={d.category} fill={CATEGORY_COLOR[d.category] ?? 'rgb(var(--c-accent))'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                <Table className="mt-4">
                  <thead><tr><Th>Collection</Th><Th align="right">Units</Th><Th align="right">Metal wt</Th><Th align="right">Revenue</Th></tr></thead>
                  <tbody>
                    {data.byCategory.map((c: any) => (
                      <tr key={c.category}>
                        <Td className="capitalize">{c.category}</Td>
                        <Td align="right" className="num">{c.units}</Td>
                        <Td align="right" className="num">{number(c.weight, 2)} g</Td>
                        <Td align="right" className="num font-medium">{money(c.revenue)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Panel>

              <Panel title="Payments received" subtitle="By method">
                {data.byPayment.length ? (
                  <Table>
                    <thead><tr><Th>Method</Th><Th align="right">Amount</Th><Th align="right">Share</Th></tr></thead>
                    <tbody>
                      {data.byPayment.map((p: any) => {
                        const totalPay = data.byPayment.reduce((s: number, x: any) => s + x.amount, 0);
                        return (
                          <tr key={p.method}>
                            <Td>{titleCase(p.method)}</Td>
                            <Td align="right" className="num">{money(p.amount)}</Td>
                            <Td align="right" className="num text-muted">
                              {totalPay ? percent((p.amount / totalPay) * 100, 0) : '—'}
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                ) : <EmptyState title="No payments in this window" />}
              </Panel>
            </div>

            <Panel title="Top pieces" subtitle="By revenue in this period">
              <Table>
                <thead>
                  <tr>
                    <Th>Piece</Th><Th>SKU</Th><Th>Collection</Th><Th align="right">Units</Th>
                    <Th align="right">Revenue</Th>{advanced && <Th align="right">Margin</Th>}
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((p: any) => (
                    <tr key={p.productId} className="transition-colors hover:bg-raised/40">
                      <Td className="font-medium text-ink">{p.name}</Td>
                      <Td className="font-mono text-[0.76rem] text-muted">{p.sku}</Td>
                      <Td className="capitalize text-muted">{p.category}</Td>
                      <Td align="right" className="num">{p.units}</Td>
                      <Td align="right" className="num font-medium">{money(p.revenue)}</Td>
                      {advanced && (
                        <Td align="right" className={clsx('num', p.margin >= 0 ? 'text-positive' : 'text-critical')}>
                          {money(p.margin)}
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Panel>
          </>
        )}
      </PageBody>
    </>
  );
}

function Tile({ label, value, accent, tone }: { label: string; value: string; accent?: boolean; tone?: string }) {
  return (
    <div className={clsx('rounded-card border bg-surface p-4', tone === 'critical' ? 'border-critical/30' : 'border-line')}>
      <p className="font-ui text-micro uppercase tracking-[0.13em] text-muted">{label}</p>
      <p className={clsx('num mt-1.5 font-ui tracking-tight text-[1.55rem]',
        accent ? 'text-accent' : tone === 'critical' ? 'text-critical' : 'text-ink')}>{value}</p>
    </div>
  );
}
