'use client';
import { SearchSelect } from '@/components/common/SearchSelect';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db, saveBusiness, uid } from '@/lib/db';
import { flow, recordSchema, split, stockAt, sum, type RecordRow } from '@/lib/business';
import { formatMoney as money } from '@/lib/utils/format';
import { useTranslation } from '../layout/language';
import { useRole } from '../auth/Access';
import { DataTable } from '../common/DataTable';
export function useRecords() {
    return useLiveQuery(() => db.business.toArray(), []) ?? [];
}
export function today() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const contacts = { name: 'Name', phone: 'WhatsApp number', gstin: 'GSTIN', address: 'Address' };
const fields = {
    Parties: contacts,
    'Business profile': contacts,
    Inventory: {
        name: 'Name',
        date: 'Date',
        qty: 'Opening quantity',
        cost: 'Unit cost',
        price: 'Selling price',
        mrp: 'MRP',
        hsn: 'HSN code',
        gst: 'GST %',
        inter: 'GST type',
    },
    'Bank accounts': {
        name: 'Bank name',
        number: 'Account number',
        holder: 'Account holder',
        branch: 'Branch',
        ifsc: 'IFSC code',
        category: 'Account type',
        balance: 'Opening balance',
    },
};
type Master = keyof typeof fields;
const amounts = ['cost', 'price', 'mrp', 'balance'];
export function Masters({ type, records }: { type: Master; records: RecordRow[] }) {
    const t = useTranslation(),
        role = useRole();
    const [edit, setEdit] = useState<RecordRow>();
    const [q, search] = useState('');
    const { docs, items, profile } = split(records);
    const { stock } = stockAt(items, docs);
    const keys = Object.entries(fields[type]);
    const active = type === 'Business profile' ? profile : edit;
    const rows = records.filter(
        (r) => r.type === type && JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
    );
    const value = (r: RecordRow, k: string) => String((r as Record<string, unknown>)[k] ?? '');
    const canWrite = role !== 'Viewer' && (type !== 'Business profile' || role === 'Admin');
    return (
        <section className="trade">
            <h1 className="title">{t(type)}</h1>
            {canWrite && (
                <form
                    key={active?.id ?? 'new'}
                    className="panel trade-grid d-print-none"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const data = Object.fromEntries(new FormData(form)) as Record<
                            string,
                            unknown
                        >;
                        for (const k in data) {
                            if (amounts.includes(k)) data[k] = Math.round(Number(data[k]) * 100);
                            else if (['gst', 'qty'].includes(k)) data[k] = Number(data[k]);
                            else if (k === 'inter') data[k] = data[k] === 'true';
                            else data[k] = String(data[k]).trim();
                        }
                        const result = recordSchema.safeParse({
                            ...data,
                            id: active?.id ?? (type === 'Business profile' ? 'profile' : uid()),
                            type,
                        });
                        if (!result.success) {
                            toast.error(t('Check fields'));
                            return;
                        }
                        try {
                            await saveBusiness(result.data);
                            toast.success(t('Saved'));
                            form.reset();
                            setEdit(undefined);
                        } catch (error) {
                            toast.error(t((error as Error).message));
                        }
                    }}
                >
                    {keys.map(([k, label]) => {
                        const amount = amounts.includes(k),
                            numeric = amount || k === 'qty' || k === 'gst';
                        const old = active ? value(active, k) : '';
                        const choices =
                            k === 'inter'
                                ? ['Local', 'Interstate']
                                : k === 'category'
                                  ? ['Savings', 'Current', 'Overdraft', 'Other']
                                  : null;
                        return (
                            <label key={k}>
                                {t(label)}
                                {choices ? (
                                    <SearchSelect name={k} defaultValue={old || undefined}>
                                        {choices.map((c, i) => (
                                            <option key={c} value={k === 'inter' ? String(!!i) : c}>
                                                {t(c)}
                                            </option>
                                        ))}
                                    </SearchSelect>
                                ) : (
                                    <input
                                        name={k}
                                        required={!['phone', 'gstin', 'address'].includes(k)}
                                        type={
                                            numeric
                                                ? 'number'
                                                : k === 'date'
                                                  ? 'date'
                                                  : k === 'phone'
                                                    ? 'tel'
                                                    : 'text'
                                        }
                                        step={numeric ? '0.01' : undefined}
                                        min={numeric && k !== 'balance' ? 0 : undefined}
                                        max={k === 'gst' ? 100 : undefined}
                                        maxLength={200}
                                        pattern={
                                            k === 'phone'
                                                ? '[+]?[0-9]{10,15}'
                                                : k === 'ifsc'
                                                  ? '[A-Za-z]{4}0[A-Za-z0-9]{6}'
                                                  : k === 'gstin'
                                                    ? '[A-Za-z0-9]{15}'
                                                    : undefined
                                        }
                                        defaultValue={
                                            active
                                                ? amount
                                                    ? Number(old) / 100
                                                    : old
                                                : k === 'date'
                                                  ? today()
                                                  : numeric
                                                    ? 0
                                                    : ''
                                        }
                                    />
                                )}
                            </label>
                        );
                    })}
                    <button className="btn">{t('Save')}</button>
                    {edit && (
                        <button
                            type="button"
                            className="btn secondary"
                            onClick={() => setEdit(undefined)}
                        >
                            {t('Cancel')}
                        </button>
                    )}
                </form>
            )}
            <div className="panel">
                <div className="between mb-3 d-print-none">
                    <input
                        type="search"
                        placeholder={t('Search')}
                        value={q}
                        onChange={(e) => search(e.target.value)}
                    />
                    <button className="btn secondary" onClick={() => window.print()}>
                        {t('Print / PDF')}
                    </button>
                </div>
                <DataTable
                    rows={rows}
                    emptyMessage={t('No records')}
                    columns={[
                        ...keys.map(([k, label]) => ({
                            header: t(label),
                            render: (r: RecordRow) =>
                                amounts.includes(k)
                                    ? money(Number(value(r, k)))
                                    : k === 'inter'
                                      ? t(value(r, k) === 'true' ? 'Interstate' : 'Local')
                                      : k === 'category'
                                        ? t(value(r, k))
                                        : value(r, k),
                        })),
                        ...(type === 'Inventory'
                            ? [
                                  {
                                      header: t('In stock'),
                                      render: (r: RecordRow) => stock.get(r.id)?.qty ?? 0,
                                  },
                                  ...['IGST', 'CGST', 'SGST'].map((name) => ({
                                      header: name,
                                      render: (r: RecordRow) =>
                                          r.type === 'Inventory'
                                              ? (name === 'IGST'
                                                    ? r.inter
                                                        ? r.gst
                                                        : 0
                                                    : r.inter
                                                      ? 0
                                                      : r.gst / 2) + '%'
                                              : '',
                                  })),
                              ]
                            : []),
                        ...(type === 'Bank accounts'
                            ? [
                                  {
                                      header: t('Balance'),
                                      render: (r: RecordRow) =>
                                          r.type === 'Bank accounts'
                                              ? money(
                                                    r.balance +
                                                        sum(
                                                            docs.filter((d) => d.bank === r.id),
                                                            flow,
                                                        ),
                                                )
                                              : '',
                                  },
                              ]
                            : []),
                        ...(canWrite && type !== 'Business profile'
                            ? [
                                  {
                                      header: t('Edit'),
                                      sortable: false,
                                      render: (r: RecordRow) => (
                                          <button
                                              className="btn secondary d-print-none"
                                              onClick={() => setEdit(r)}
                                          >
                                              {t('Edit')}
                                          </button>
                                      ),
                                  },
                              ]
                            : []),
                    ]}
                />
            </div>
        </section>
    );
}
