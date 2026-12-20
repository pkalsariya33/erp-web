// Amounts and opening balances are stored in paise.
export type Year = {
    id: string;
    label: string;
    start: string;
    end: string;
    opening: number;
    active: boolean;
    closed?: boolean;
};

export type Account = { id: string; name: string; code: string; category: string; opening: number };

export type Entry = {
    id: string;
    yearId: string;
    date: string;
    type: 'receipt' | 'payment';
    accountId: string;
    description: string;
    ref: string;
    amount: number;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
};

export type Audit = {
    id: string;
    action: string;
    recordId: string;
    previous?: unknown;
    next?: unknown;
    at: string;
};
