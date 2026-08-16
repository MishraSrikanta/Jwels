/** Invoice register and the on-screen invoice document (print + PDF). */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Printer, Receipt, Search } from 'lucide-react';
import clsx from 'clsx';
import { api, tokenStore } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { date, money, number, titleCase, weight } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, Table, Td, Th, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';

export function Invoices() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const debounced = useDebounced(search);

  const { data, loading } = useAsync<any>(
    () => api.get('/invoices', {
      search: debounced || undefined, status: status || undefined,
      from: from || undefined, to: to || undefined, perPage: 60,
    }),
    [debounced, status, from, to],
  );

  const s = data?.summary;

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle="Every tax invoice raised at the counter"
        actions={<Link to="/app/pos"><Button icon={<Receipt size={15} />}>New sale</Button></Link>}
        meta={
          <div className="flex flex-wrap items-end gap-2">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Invoice number, customer or phone" className="h-10 pl-9" />
            </div>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 w-36">
              <option value="">Any status</option>
              <option value="paid">Paid</option>
              <option value="partial">Partly paid</option>
              <option value="unpaid">Unpaid</option>
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 w-40" />
          </div>
        }
      />

      <PageBody className="space-y-5">
        {s && (
          <div className="grid gap-3 sm:grid-cols-4">
            <Summary label="Invoices" value={number(s.count)} />
            <Summary label="Billed" value={money(s.billed)} accent />
            <Summary label="Collected" value={money(s.collected)} />
            <Summary label="Outstanding" value={money(s.outstanding)} tone={s.outstanding > 0 ? 'warning' : undefined} />
          </div>
        )}

        <div className="rounded-card border border-line bg-surface">
          {loading ? <Skeleton className="m-5 h-72" /> : !data?.invoices.length ? (
            <EmptyState
              title="No invoices in this window"
              body="Raise a sale at the counter and its invoice will appear here immediately."
              action={<Link to="/app/pos"><Button>Open the counter</Button></Link>}
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Invoice</Th><Th>Date</Th><Th>Customer</Th><Th align="right">Taxable</Th>
                  <Th align="right">GST</Th><Th align="right">Total</Th><Th>Status</Th><Th />
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((inv: any) => (
                  <tr key={inv.id} className="transition-colors hover:bg-raised/40">
                    <Td className="whitespace-nowrap font-mono text-[0.8rem] text-accent">{inv.invoiceNumber}</Td>
                    <Td className="whitespace-nowrap text-[0.82rem] text-muted">{date(inv.issuedAt)}</Td>
                    <Td>
                      <p className="text-ink">{inv.customerSnapshot?.name ?? 'Walk-in Customer'}</p>
                      {inv.customerSnapshot?.gstin && (
                        <p className="font-mono text-[0.7rem] text-faint">{inv.customerSnapshot.gstin}</p>
                      )}
                    </Td>
                    <Td align="right" className="num">{money(inv.totals.taxableTotal)}</Td>
                    <Td align="right" className="num text-muted">{money(inv.totals.taxTotal)}</Td>
                    <Td align="right" className="num font-medium">{money(inv.totals.grandTotal)}</Td>
                    <Td>
                      <Badge tone={inv.status === 'paid' ? 'positive' : inv.status === 'partial' ? 'warning' : 'critical'}>
                        {titleCase(inv.status)}
                      </Badge>
                    </Td>
                    <Td>
                      <Link to={`/app/invoices/${inv.id}`}>
                        <Button size="sm" variant="ghost">Open</Button>
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </PageBody>
    </>
  );
}

function Summary({ label, value, accent, tone }: { label: string; value: string; accent?: boolean; tone?: string }) {
  return (
    <div className={clsx('rounded-card border bg-surface p-4', tone === 'warning' ? 'border-warning/30' : 'border-line')}>
      <p className="font-ui text-micro uppercase tracking-[0.13em] text-muted">{label}</p>
      <p className={clsx('num mt-1.5 font-ui tracking-tight text-[1.6rem]',
        accent ? 'text-accent' : tone === 'warning' ? 'text-warning' : 'text-ink')}>{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------ invoice view */

export function InvoiceView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const [settling, setSettling] = useState(false);

  const { data, loading, reload } = useAsync<any>(() => api.get(`/invoices/${id}`), [id]);

  /**
   * The PDF route requires a bearer token, so it cannot be a plain <a href>.
   * Fetch it as a blob and hand the browser an object URL instead.
   */
  const openPdf = async (download: boolean) => {
    try {
      const res = await fetch(`/api/invoices/${id}/pdf${download ? '?download=1' : ''}`, {
        headers: { Authorization: `Bearer ${tokenStore.get()}` },
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not generate the PDF.');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `${data.invoice.invoiceNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        window.open(url, '_blank', 'noopener');
      }
      // Give the browser a beat to consume the blob before revoking it.
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  if (loading) return <PageBody><Skeleton className="h-[600px]" /></PageBody>;
  if (!data) return <PageBody><EmptyState title="Invoice not found" /></PageBody>;

  const { invoice, business, customer } = data;
  const interState = invoice.interState;

  return (
    <>
      <PageHeader
        title={invoice.invoiceNumber}
        subtitle={`${date(invoice.issuedAt)} · ${customer?.name ?? 'Walk-in Customer'}`}
        actions={
          <>
            <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => navigate('/app/invoices')}>Back</Button>
            {invoice.balanceDue > 0 && <Button variant="secondary" onClick={() => setSettling(true)}>Record payment</Button>}
            <Button variant="secondary" icon={<Printer size={15} />} onClick={() => window.print()}>Print</Button>
            {can('module.pdf_invoice') && (
              <>
                <Button variant="secondary" onClick={() => openPdf(false)}>Preview PDF</Button>
                <Button icon={<Download size={15} />} onClick={() => openPdf(true)}>Download</Button>
              </>
            )}
          </>
        }
      />

      <PageBody>
        {/* On-screen document. Mirrors the PDF closely so print output matches. */}
        <article className="mx-auto max-w-4xl rounded-card border border-line bg-surface p-8 shadow-soft sm:p-12 print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-accent pb-6">
            <div className="flex gap-4">
              {business.logoUrl && <img src={business.logoUrl} alt="" className="h-14 w-14 object-contain" />}
              <div>
                <h2 className="font-display text-[1.7rem] font-normal leading-tight text-ink">{business.name}</h2>
                {business.tagline && <p className="text-[0.8rem] italic text-accent">{business.tagline}</p>}
                <address className="mt-2 not-italic text-[0.78rem] leading-relaxed text-muted">
                  {business.legalName !== business.name && <>{business.legalName}<br /></>}
                  {[business.address?.line1, business.address?.line2].filter(Boolean).join(', ')}<br />
                  {[business.address?.city, business.address?.state, business.address?.pincode].filter(Boolean).join(', ')}<br />
                  {business.phone} · {business.email}
                </address>
              </div>
            </div>

            <div className="text-right">
              <p className="font-ui text-[0.95rem] uppercase tracking-[0.2em] text-ink">Tax Invoice</p>
              {business.gst?.registered && (
                <p className="mt-2 font-mono text-[0.76rem] text-muted">
                  GSTIN {business.gst.gstin}<br />State code {business.gst.stateCode}
                </p>
              )}
            </div>
          </header>

          <div className="grid gap-8 border-b border-line py-6 sm:grid-cols-2">
            <div>
              <p className="font-ui text-micro uppercase tracking-[0.16em] text-accent">Billed to</p>
              <p className="mt-2 text-[1.05rem] font-medium text-ink">{customer?.name ?? 'Walk-in Customer'}</p>
              {customer && (
                <address className="mt-1 not-italic text-[0.82rem] leading-relaxed text-muted">
                  {[customer.address?.line1, customer.address?.line2].filter(Boolean).join(', ')}
                  {customer.address?.city && <><br />{[customer.address.city, customer.address.state, customer.address.pincode].filter(Boolean).join(', ')}</>}
                  {customer.phone && <><br />{customer.phone}</>}
                  {customer.gstin && <><br />GSTIN {customer.gstin}</>}
                </address>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:justify-items-end sm:text-right">
              <Meta label="Invoice number" value={invoice.invoiceNumber} />
              <Meta label="Date" value={date(invoice.issuedAt)} />
              <Meta label="Payment" value={titleCase(invoice.paymentSummary)} />
              <Meta label="Place of supply" value={`${invoice.placeOfSupply} ${interState ? '(Inter-state)' : '(Intra-state)'}`} />
            </dl>
          </div>

          <div className="-mx-2 overflow-x-auto py-4">
            <table className="w-full min-w-[640px] border-collapse text-left text-[0.8rem]">
              <thead>
                <tr className="bg-raised/60">
                  <Th>#</Th><Th>Item</Th><Th>Purity</Th><Th align="right">Qty</Th>
                  <Th align="right">Net wt</Th><Th align="right">Rate/g</Th><Th align="right">Making</Th>
                  <Th align="right">Disc.</Th><Th align="right">Taxable</Th><Th align="right">GST</Th><Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item: any, i: number) => (
                  <tr key={`${item.productId}-${i}`}>
                    <Td className="text-muted">{i + 1}</Td>
                    <Td>
                      <p className="font-medium text-ink">{item.name}</p>
                      <p className="font-mono text-[0.68rem] text-faint">SKU {item.sku} · HSN {item.hsn}</p>
                    </Td>
                    <Td className="capitalize">{item.material} {item.purity}</Td>
                    <Td align="right" className="num">{item.quantity}</Td>
                    <Td align="right" className="num">{number(item.netWeight, 3)}</Td>
                    <Td align="right" className="num">{item.ratePerGram ? money(item.ratePerGram) : '—'}</Td>
                    <Td align="right" className="num">{money(item.makingCharge)}</Td>
                    <Td align="right" className="num text-accent">{item.discount ? `−${money(item.discount)}` : '—'}</Td>
                    <Td align="right" className="num">{money(item.taxable, true)}</Td>
                    <Td align="right" className="num text-muted">
                      {item.gstRate}%<br />{money(item.cgst + item.sgst + item.igst, true)}
                    </Td>
                    <Td align="right" className="num font-medium">{money(item.total, true)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-8 pt-4 sm:grid-cols-2">
            <div>
              <p className="font-ui text-micro uppercase tracking-[0.16em] text-accent">Amount in words</p>
              <p className="mt-2 text-[0.9rem] italic leading-relaxed text-ink">{invoice.amountInWords}</p>

              {Boolean(invoice.payments?.length) && (
                <div className="mt-6">
                  <p className="font-ui text-micro uppercase tracking-[0.16em] text-accent">Payments</p>
                  <ul className="mt-2 space-y-1">
                    {invoice.payments.map((p: any, i: number) => (
                      <li key={i} className="flex justify-between gap-4 text-[0.82rem]">
                        <span className="text-muted">{titleCase(p.method)}{p.reference ? ` · ${p.reference}` : ''}</span>
                        <span className="num text-ink">{money(p.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <dl className="space-y-2 self-start rounded-card bg-raised/40 p-5 text-[0.86rem]">
              <TotalLine label="Subtotal" value={money(invoice.totals.subtotal, true)} />
              {invoice.totals.discountTotal > 0 && (
                <TotalLine label="Discount" value={`− ${money(invoice.totals.discountTotal, true)}`} accent />
              )}
              <TotalLine label="Taxable amount" value={money(invoice.totals.taxableTotal, true)} />
              {interState ? (
                <TotalLine label={`IGST ${invoice.totals.gstRate}%`} value={money(invoice.totals.igstTotal, true)} />
              ) : (
                <>
                  <TotalLine label={`CGST ${invoice.totals.gstRate / 2}%`} value={money(invoice.totals.cgstTotal, true)} />
                  <TotalLine label={`SGST ${invoice.totals.gstRate / 2}%`} value={money(invoice.totals.sgstTotal, true)} />
                </>
              )}
              {Boolean(invoice.totals.roundOff) && (
                <TotalLine label="Round off" value={money(invoice.totals.roundOff, true)} />
              )}

              <div className="!mt-4 flex items-baseline justify-between border-t border-accent pt-3">
                <dt className="font-ui text-[0.82rem] font-medium uppercase tracking-[0.12em] text-ink">Grand total</dt>
                <dd className="num font-ui tracking-tight text-[1.7rem] text-ink">{money(invoice.totals.grandTotal)}</dd>
              </div>

              {invoice.balanceDue > 0 && (
                <div className="flex justify-between text-critical">
                  <dt>Balance due</dt><dd className="num font-medium">{money(invoice.balanceDue)}</dd>
                </div>
              )}
            </dl>
          </div>

          <footer className="mt-10 border-t border-line pt-5 text-[0.72rem] leading-relaxed text-muted">
            <p className="mb-3">{business.settings?.billing?.terms ?? 'Goods once sold are exchangeable as per store policy against the original invoice.'}</p>
            <p className="text-faint">This is a computer generated invoice.</p>
          </footer>
        </article>
      </PageBody>

      {settling && (
        <SettleModal
          invoice={invoice}
          onClose={() => setSettling(false)}
          onSaved={() => { setSettling(false); reload(); }}
        />
      )}
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-ui text-micro uppercase tracking-[0.14em] text-faint">{label}</dt>
      <dd className="mt-0.5 text-[0.86rem] font-medium text-ink">{value}</dd>
    </div>
  );
}

function TotalLine({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={clsx('num', accent ? 'text-accent' : 'text-ink')}>{value}</dd>
    </div>
  );
}

function SettleModal({ invoice, onClose, onSaved }: { invoice: any; onClose: () => void; onSaved: () => void }) {
  const { business } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [method, setMethod] = useState('cash');
  const [amount, setAmount] = useState(invoice.balanceDue);
  const [reference, setReference] = useState('');

  const save = async () => {
    setSaving(true);
    try {
      await api.post(`/invoices/${invoice.id}/payments`, { method, amount: Number(amount), reference: reference || undefined });
      toast.push('Payment recorded.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="sm" title="Record payment"
      description={`${money(invoice.balanceDue)} outstanding on ${invoice.invoiceNumber}`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Record</Button></>}>
      <div className="space-y-4">
        <Field label="Method">
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {(business?.settings?.billing?.paymentMethods ?? ['cash', 'upi', 'card']).map((m: string) => (
              <option key={m} value={m}>{titleCase(m)}</option>
            ))}
          </Select>
        </Field>
        <Field label="Amount" required>
          <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} max={invoice.balanceDue} />
        </Field>
        <Field label="Reference" hint="UPI ref, cheque number, card last four">
          <Input value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
