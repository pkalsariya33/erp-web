export const stores = [
    'financialYears',
    'settings',
    'business',
    'ledgerAccounts',
    'openingBalances',
    'cashBookTransactions',
    'auditLogs',
] as const;

export type Store = (typeof stores)[number];

export type Value = { id: string; [field: string]: unknown } | null;

export type Change = { store: Store; id: string; revision: number; value: Value };

export type Pending = Change & { token: string };

export type Result = Change & { conflict?: 'edited' | 'duplicate' };

export type SyncRow = {
    key: string;
    store: Store;
    id: string;
    revision: number;
    token: string;
    state: 'pending' | 'clean' | 'conflict';
    remote?: Result;
};

export type SyncInfo = {
    id: 'book';
    book: string;
    cursor: number;
    lastSync?: string;
    enabled: boolean;
};

export type Reply = { book: string; results: Result[]; updates: Change[]; more: boolean };

export const rowKey = (store: Store, id: string) => store + ':' + id;
