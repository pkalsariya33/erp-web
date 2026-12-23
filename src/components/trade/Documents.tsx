import { SearchSelect } from '@/components/common/SearchSelect';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    billKinds,
    groups,
    links,
    outstanding,
    split,
    totals,
    type Doc,
    type Kind,
    type Line,
    type RecordRow,
} from '@/lib/business';
import { saveBusiness, uid } from '@/lib/db';
import { formatMoney as money } from '@/lib/utils/format';
import { useTranslation } from '../layout/language';
import { useRole } from '../auth/Access';
import { today } from './Masters';
import { Invoice } from './Invoice';
import { DataTable } from '../common/DataTable';

const empty = (): Line => ({ product: '', name: '', qty: 1, hsn: '', rate: 0, gst: 0 });
type Group = keyof typeof groups;
export function Documents({ group, records }: { group: Group; records: RecordRow[] }) {
    const t = useTranslation();
    const [kind, choose] = useState<Kind>(groups[group][0]);
    const [preview, open] = useState<Doc>();
    const [q, search] = useState('');
    const role = useRole();
    const { docs } = split(records);
    if (preview) return <Invoice doc={preview} onClose={() => open(undefined)} />;
    return (
        <section className="trade">
            <h1 className="title">{t(group)}</h1>
            <div className="trade-tabs">
                {groups[group].map((k) => (
                    <button
                        key={k}
                        className={'btn ' + (k === kind ? '' : 'secondary')}
                        onClick={() => {
                            choose(k);
                            search('');
                        }}
                    >
                        {t(k)}
                    </button>
                ))}
            </div>
            {role !== 'Viewer' && (
                <DocumentForm key={kind} kind={kind} group={group} records={records} open={open} />
            )}
            <div className="panel">
                <div className="between mb-3">
                    <h3>{t(kind)}</h3>
                    <input
                        type="search"
                        placeholder={t('Search')}
                        value={q}
                        onChange={(e) => search(e.target.value)}
                    />
                </div>
                <DataTable
                    rows={docs
                        .filter(
                            (d) =>
                                d.kind === kind &&
                                [d.name, d.buyer.name, d.date]
                                    .join(' ')
                                    .toLowerCase()
                                    .includes(q.toLowerCase()),
                        )
                        .sort((a, b) => b.date.localeCompare(a.date))}
                    emptyMessage={t('No records')}
                    columns={[
                        { header: t('Date'), render: (d) => d.date },
                        { header: t('Number'), render: (d) => d.name },
                        { header: t('Party'), render: (d) => d.buyer.name },
                        {
                            header: t('Total'),
                            render: (d) => money(totals(d).total),
                            sortValue: (d) => totals(d).total,
                        },
                        {
                            header: t('Outstanding'),
                            render: (d) =>
                                Object.values(links).includes(d.kind)
                                    ? money(outstanding(d, docs))
                                    : '—',
                        },
                        {
                            header: t('Print / PDF'),
                            sortable: false,
                            render: (d) => (
                                <button className="btn secondary" onClick={() => open(d)}>
                                    {t('View')}
                                </button>
                            ),
                        },
                    ]}
                />
            </div>
        </section>
    );
}
function DocumentForm({
    kind,
    group,
    records,
    open,
}: {
    kind: Kind;
    group: Group;
    records: RecordRow[];
    open: (d: Doc) => void;
}) {
    const t = useTranslation();
    const { parties, items, banks, docs, profile } = split(records);
    const [party, setParty] = useState('');
    const [ref, setRef] = useState('');
    const [lines, setLines] = useState([empty()]);
    const [inter, setInter] = useState(false);
    const [busy, setBusy] = useState(false);
    const linked = links[kind],
        returning = kind === 'Sales return';
    const stock = (group === 'Sales' || group === 'Purchases') && (!linked || returning);
    const tax = stock || kind === 'Expense bill' || kind === 'Expense order';
    const financial = billKinds.includes(kind) || !!linked || group === 'Loans';
    const source = docs.find((d) => d.id === ref);
    const total = totals({ lines, inter });
    const change = (i: number, v: Partial<Line>) =>
        setLines(lines.map((l, j) => (i === j ? { ...l, ...v } : l)));
    if (!parties.length || (stock && !items.length) || (kind === 'Tax invoice' && !profile))
        return (
            <div className="panel d-flex align-items-center flex-wrap gap-2">
                {t('Required before entry')}
                {!parties.length && (
                    <a className="btn secondary" href="/parties">
                        {t('Parties')}
                    </a>
                )}
                {stock && !items.length && (
                    <a className="btn secondary" href="/inventory">
                        {t('Inventory')}
                    </a>
                )}
                {kind === 'Tax invoice' && !profile && (
                    <a className="btn secondary" href="/business">
                        {t('Business profile')}
                    </a>
                )}
            </div>
        );
    return (
        <form
            className="panel"
            onSubmit={async (e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const buyer = parties.find((p) => p.id === party)!;
                const doc: Doc = {
                    id: uid(),
                    type: 'Document',
                    name: String(data.get('number')).trim(),
                    kind,
                    created: new Date().toISOString(),
                    date: String(data.get('date')),
                    party,
                    ref,
                    bank: String(data.get('bank') ?? ''),
                    lines,
                    inter,
                    buyer,
                    seller: profile ?? { name: '—', gstin: '', address: '', phone: '' },
                    place: String(data.get('place') ?? ''),
                };
                setBusy(true);
                try {
                    await saveBusiness(doc);
                    toast.success(t('Saved'));
                    open(doc);
                } catch (e) {
                    toast.error(
                        t(e instanceof Error && e.name !== 'ZodError' ? e.message : 'Check fields'),
                    );
                } finally {
                    setBusy(false);
                }
            }}
        >
            <div className="trade-grid">
                <label>
                    {t('Number')}
                    <input required name="number" maxLength={16} pattern="([A-Za-z0-9]|/|-)+" />
                </label>
                <label>
                    {t('Date')}
                    <input name="date" required type="date" defaultValue={today()} />
                </label>
                <label>
                    {t('Party')}
                    <SearchSelect
                        required
                        value={party}
                        onChange={(e) => {
                            setParty(e.target.value);
                            setRef('');
                            setLines([empty()]);
                        }}
                    >
                        <option value="">—</option>
                        {parties.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </SearchSelect>
                </label>
                {linked && (
                    <label>
                        {t(linked)}
                        <SearchSelect
                            required
                            value={ref}
                            onChange={(e) => {
                                const d = docs.find((d) => d.id === e.target.value);
                                setRef(e.target.value);
                                if (d) {
                                    setInter(returning && d.inter);
                                    setLines(
                                        returning
                                            ? d.lines
                                            : [
                                                  {
                                                      ...empty(),
                                                      name: d.name,
                                                      rate: outstanding(d, docs),
                                                  },
                                              ],
                                    );
                                }
                            }}
                        >
                            <option value="">—</option>
                            {docs
                                .filter(
                                    (d) =>
                                        d.kind === linked &&
                                        d.party === party &&
                                        (returning || outstanding(d, docs) > 0),
                                )
                                .map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name} ·{' '}
                                        {money(returning ? totals(d).total : outstanding(d, docs))}
                                    </option>
                                ))}
                        </SearchSelect>
                    </label>
                )}
                {tax && (
                    <>
                        <label>
                            {t('GST type')}
                            <SearchSelect
                                disabled={returning}
                                value={String(inter)}
                                onChange={(e) => setInter(e.target.value === 'true')}
                            >
                                <option value="false">{t('Local')}</option>
                                <option value="true">{t('Interstate')}</option>
                            </SearchSelect>
                        </label>
                        <label>
                            {t('Place of supply')}
                            <input name="place" required={kind === 'Tax invoice'} />
                        </label>
                    </>
                )}
                {financial && (
                    <label>
                        {t('Payment')}
                        <SearchSelect name="bank">
                            <option value="cash">{t('Cash')}</option>
                            {billKinds.includes(kind) && (!returning || !source?.bank) && (
                                <option value="">{t('Credit')}</option>
                            )}
                            {banks.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name} · {b.number.slice(-4)}
                                </option>
                            ))}
                        </SearchSelect>
                    </label>
                )}
            </div>
            {lines.map((l, i) => (
                <div key={i} className="trade-grid trade-line">
                    {stock ? (
                        <label>
                            {t('Item')}
                            <SearchSelect
                                required
                                disabled={returning}
                                value={l.product}
                                onChange={(e) => {
                                    const item = items.find((x) => x.id === e.target.value);
                                    if (!item) {
                                        change(i, empty());
                                        return;
                                    }
                                    if (!i) setInter(item.inter);
                                    change(i, {
                                        name: item.name,
                                        product: item.id,
                                        hsn: item.hsn,
                                        gst: item.gst,
                                        rate: group === 'Purchases' ? item.cost : item.price,
                                    });
                                }}
                            >
                                <option value="">—</option>
                                {items.map((x) => (
                                    <option key={x.id} value={x.id}>
                                        {x.name}
                                    </option>
                                ))}
                            </SearchSelect>
                        </label>
                    ) : (
                        <label>
                            {t('Description')}
                            <input
                                required
                                value={l.name}
                                onChange={(e) => change(i, { name: e.target.value })}
                            />
                        </label>
                    )}
                    {stock && (
                        <label>
                            {t('Quantity')}
                            <input
                                type="number"
                                required
                                step=".01"
                                min=".01"
                                value={l.qty || ''}
                                onChange={(e) => change(i, { qty: Number(e.target.value) })}
                            />
                        </label>
                    )}
                    <label>
                        {t(stock ? 'Rate' : 'Amount')} ₹
                        <input
                            required
                            type="number"
                            min="0"
                            step=".01"
                            readOnly={returning}
                            value={l.rate ? l.rate / 100 : ''}
                            onChange={(e) => change(i, { rate: Math.round(+e.target.value * 100) })}
                        />
                    </label>
                    {tax && (
                        <label>
                            GST %
                            <input
                                required
                                type="number"
                                step=".01"
                                min="0"
                                max="100"
                                readOnly={returning}
                                value={l.gst}
                                onChange={(e) => change(i, { gst: +e.target.value })}
                            />
                        </label>
                    )}
                    {lines.length > 1 && (
                        <button
                            type="button"
                            className="btn secondary"
                            onClick={() => setLines(lines.filter((_, j) => j !== i))}
                        >
                            {t('Remove')}
                        </button>
                    )}
                </div>
            ))}
            <div className="d-flex align-items-center flex-wrap gap-3 mt-3">
                {stock && !returning && (
                    <button
                        className="btn secondary"
                        type="button"
                        onClick={() => setLines([...lines, empty()])}
                    >
                        + {t('Item')}
                    </button>
                )}
                {tax && (
                    <span>
                        {inter
                            ? 'IGST ' + money(total.igst)
                            : 'CGST ' + money(total.cgst) + ' · SGST ' + money(total.sgst)}
                    </span>
                )}
                <strong className="ms-auto">
                    {t('Total')} {money(total.total)}
                </strong>
                <button className="btn" disabled={busy}>
                    {t('Save')}
                </button>
            </div>
        </form>
    );
}
