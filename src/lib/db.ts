'use client';

import Dexie, { type Table } from 'dexie';
import { recordSchema, validateBook, type RecordRow } from './business';
import type { Account, Audit, Entry, Year } from '@/types/records';
import { rowKey, type Store, type SyncRow, type SyncInfo } from './sync/types';

export type Customer = {
    id: string;
    name: string;
    address: string;
    dateTime: string;
    product: string;
    phone: string;
    email: string;
    companyName?: string;
};

class CashDB extends Dexie {
    business!: Table<RecordRow, string>;
    customers!: Table<Customer, string>;
    syncRows!: Table<SyncRow, string>;
    syncInfo!: Table<SyncInfo, string>;
    financialYears!: Table<Year>;
    ledgerAccounts!: Table<Account>;
    cashBookTransactions!: Table<Entry>;
    ledgerTransactions!: Table<Entry>;
    openingBalances!: Table<{ id: string; yearId: string; amount: number }>;
    settings!: Table<{ id: string; value: unknown }>;
    auditLogs!: Table<Audit>;
    constructor(userId?: string) {
        super(userId ? 'rojmel-user-' + userId : 'gujarat-digital-khata');
        this.version(1).stores({
            financialYears: 'id,active,start',
            ledgerAccounts: 'id,name,code,category',
            cashBookTransactions: 'id,yearId,date,type,accountId,ref,[yearId+date]',
            ledgerTransactions: 'id,yearId,date,type,accountId',
            openingBalances: 'id,yearId',
            settings: 'id',
            auditLogs: 'id,action,recordId,at',
        });
        this.version(2).stores({ syncRows: 'key,state', syncInfo: 'id' });
        this.version(3).stores({ customers: 'id,dateTime' });
        this.version(4).stores({ business: 'id' });
    }
}

export let db = new CashDB();

export async function saveBusiness(record: RecordRow) {
    const row = recordSchema.parse(record);
    await db.transaction('rw', db.business, async () => {
        await db.business.put(row);
        // A validation error rolls back the entire write, including edits.
        validateBook(await db.business.toArray());
    });
}

// Call inside the same transaction as the business write, including deletions.
export async function markPending(store: Store, id: string) {
    const key = rowKey(store, id);
    const old = await db.syncRows.get(key);

    await db.syncRows.put({
        key,
        id,
        store,
        revision: old?.revision ?? 0,
        state: 'pending',
        token: uid(),
    });
}

export async function saveDepartment(value: string) {
    await db.transaction('rw', db.settings, db.syncRows, async () => {
        await db.settings.put({ id: 'department', value });
        await markPending('settings', 'department');
    });
}

export const uid = () =>
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let initializationTask: Promise<void> | undefined;

export function initialize(userId?: string) {
    if (!initializationTask) {
        if (userId) db = new CashDB(userId);
        let timeoutId: ReturnType<typeof setTimeout>;
        const timeout = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(
                () => reject(new Error('ડેટાબેઝ શરૂ થવામાં ઘણો સમય લાગ્યો. Browserમાં IndexedDB તપાસો.')),
                15000,
            );
        });

        initializationTask = Promise.race([initializeDatabase(userId), timeout])
            .finally(() => clearTimeout(timeoutId))
            .catch((error: unknown) => {
                initializationTask = undefined;
                db.close();
                throw error;
            });
    }

    return initializationTask;
}

async function initializeDatabase(userId?: string) {
    if (typeof indexedDB === 'undefined') {
        throw new Error('આ browserમાં IndexedDB ઉપલબ્ધ નથી. સામાન્ય browser windowમાં app ખોલો.');
    }
    if (await db.financialYears.count()) return;

    const now = new Date(),
        y = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;

    await db.transaction('rw', db.financialYears, db.ledgerAccounts, db.settings, async () => {
        if (await db.financialYears.count()) return;
        if (userId) {
            await db.ledgerAccounts.add({
                id: 'general',
                name: 'General',
                code: '001',
                category: 'સામાન્ય',
                opening: 0,
            });
        }
        await db.financialYears.add({
            id: `${y}-${y + 1}`,
            label: `${y}-${y + 1}`,
            start: `${y}-04-01`,
            end: `${y + 1}-03-31`,
            opening: 0,
            active: true,
        });
        await db.settings.put({ id: 'department', value: 'ગુજરાત પાણી પુરવઠા વિભાગ' });
    });
}

export async function saveEntry(
    input: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>,
    existing?: Entry,
) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0)
        throw Error('રકમ શૂન્યથી વધુ પૂર્ણ પૈસામાં દાખલ કરો');

    const id = existing?.id ?? uid(),
        at = new Date().toISOString(),
        entry: Entry = { ...input, id, createdAt: existing?.createdAt ?? at, updatedAt: at };

    await db.transaction(
        'rw',
        db.syncRows,
        db.cashBookTransactions,
        db.ledgerTransactions,
        db.auditLogs,
        async () => {
            if (existing) await assertCurrent(existing);
            if (input.ref) {
                const duplicate = await db.cashBookTransactions
                    .where('ref')
                    .equals(input.ref)
                    .filter(
                        (x) => x.yearId === input.yearId && x.type === input.type && x.id !== id,
                    )
                    .first();

                if (duplicate) throw Error('આ પહોંચ/વાઉચર નંબર પહેલેથી નોંધાયેલ છે');
            }
            await db.cashBookTransactions.put(entry);
            await db.ledgerTransactions.put(entry);

            const auditId = uid();

            await markPending('cashBookTransactions', id);
            await markPending('auditLogs', auditId);
            await db.auditLogs.add({
                id: auditId,
                action: existing ? 'સંપાદન' : 'નોંધણી',
                recordId: id,
                previous: existing,
                next: entry,
                at,
            });
        },
    );
}

async function assertCurrent(entry: Entry) {
    const saved = await db.cashBookTransactions.get(entry.id);

    if (!saved || saved.updatedAt !== entry.updatedAt)
        throw Error('આ નોંધ બદલાઈ છે. ફરીથી ખોલીને ફેરફાર કરો.');
}

export async function deleteEntry(e: Entry) {
    await db.transaction(
        'rw',
        db.syncRows,
        db.cashBookTransactions,
        db.ledgerTransactions,
        db.auditLogs,
        async () => {
            await assertCurrent(e);
            await db.cashBookTransactions.delete(e.id);
            await db.ledgerTransactions.delete(e.id);

            const auditId = uid();

            await markPending('cashBookTransactions', e.id);
            await markPending('auditLogs', auditId);
            await db.auditLogs.add({
                id: auditId,
                action: 'કાઢી નાખવું',
                recordId: e.id,
                previous: e,
                at: new Date().toISOString(),
            });
        },
    );
}

export async function addAccount(a: Omit<Account, 'id'>) {
    const x = { ...a, id: uid() };

    await db.transaction('rw', db.ledgerAccounts, db.auditLogs, db.syncRows, async () => {
        const auditId = uid();

        await markPending('ledgerAccounts', x.id);
        await markPending('auditLogs', auditId);
        await db.ledgerAccounts.add(x);
        await db.auditLogs.add({
            id: auditId,
            action: 'ખાતું બનાવ્યું',
            recordId: x.id,
            next: x,
            at: new Date().toISOString(),
        });
    });
}
