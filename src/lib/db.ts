'use client';

import Dexie, { type Table } from 'dexie';
import type { RecordRow } from './business';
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
    businessType?: string;
    gstin?: string;
    unit?: string;
    quantity?: string;
    rate?: string;
    notes?: string;
};

class CashDB extends Dexie {
    business!: Table<RecordRow, string>;
    customers!: Table<Customer, string>;
    syncRows!: Table<SyncRow, string>;
    syncInfo!: Table<SyncInfo, string>;
    settings!: Table<{ id: string; value: unknown }>;
    constructor(userId?: string) {
        super(userId ? 'rojmel-user-' + userId : 'gujarat-digital-khata');
        // Retain the original store names for existing backups and sync clients.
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

        initializationTask = Promise.race([initializeDatabase(), timeout])
            .finally(() => clearTimeout(timeoutId))
            .catch((error: unknown) => {
                initializationTask = undefined;
                db.close();
                throw error;
            });
    }

    return initializationTask;
}

async function initializeDatabase() {
    if (typeof indexedDB === 'undefined') {
        throw new Error('આ browserમાં IndexedDB ઉપલબ્ધ નથી. સામાન્ય browser windowમાં app ખોલો.');
    }
    await db.open();
}
