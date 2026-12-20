import type { Role } from '../access';
import { db, markPending, uid } from '../db';
import {
    stores,
    rowKey,
    type Change,
    type Reply,
    type Result,
    type Pending,
    type SyncRow,
} from './types';

async function post(body: unknown, key?: string): Promise<Reply> {
    const response = await fetch('/api/sync', {
        method: 'POST',
        cache: 'no-store',
        signal: AbortSignal.timeout(30000),
        headers: {
            'Content-Type': 'application/json',
            'X-Khata': 'sync',
            ...(key ? { Authorization: 'Bearer ' + key } : {}),
        },
        body: JSON.stringify(body),
    });

    if (response.status === 401) throw Error('સિંક કી ફરી આપો');
    if (response.status === 409) throw Error('આ અલગ ખાતાવહી છે. અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો.');
    if (response.status === 400 || response.status === 413)
        throw Error('રેકોર્ડનું માળખું અથવા કદ તપાસો');
    if (!response.ok) throw Error('સર્વર સાથે જોડાણ થયું નથી');

    return response.json();
}

export async function connect(key: string) {
    const previous = await db.syncInfo.get('book');
    const { book } = await post({ book: previous?.book, cursor: 0, changes: [] }, key);

    await db.transaction('rw', db.tables, async () => {
        const info = await db.syncInfo.get('book');

        if (!info) {
            // Existing installations have records that predate the outbox.
            for (const store of stores) {
                const ids = await db.table(store).toCollection().primaryKeys();

                for (const id of ids) {
                    if (typeof id !== 'string') throw Error('રેકોર્ડનો ID તપાસો');
                    if (store === 'settings' && id !== 'department') continue;
                    if (!(await db.syncRows.get(rowKey(store, id)))) await markPending(store, id);
                }
            }
        }
        await db.syncInfo.put({ id: 'book', book, cursor: info?.cursor ?? 0, enabled: true });
    });
}

export async function disconnect() {
    await db.syncInfo.update('book', { enabled: false });
    await post({ disconnect: true });
}

async function applyRemote(change: Change) {
    const { store, id, value } = change;
    const targets = store === 'cashBookTransactions' ? [store, 'ledgerTransactions'] : [store];

    for (const name of targets) {
        if (value === null) await db.table(name).delete(id);
        else await db.table(name).put(value);
    }
    await db.syncRows.put({
        key: rowKey(store, id),
        store,
        id,
        revision: change.revision,
        state: 'clean',
        token: '',
    });
}

export async function resolveConflict(row: SyncRow, keepLocal: boolean) {
    await db.transaction('rw', db.tables, async () => {
        const current = await db.syncRows.get(row.key);

        if (!current?.remote || current.token !== row.token) return;
        if (!keepLocal) await applyRemote(current.remote);
        else
            await db.syncRows.put({
                ...current,
                revision: current.remote.revision,
                token: uid(),
                state: 'pending',
                remote: undefined,
            });
    });
}

async function batch(role: Role) {
    return db.transaction('r', db.tables, async () => {
        const info = await db.syncInfo.get('book');

        if (!info?.enabled) return;

        const pending =
            role === 'Viewer'
                ? []
                : await db.syncRows
                      .where('state')
                      .equals('pending')
                      .filter(
                          (r) =>
                              role === 'Admin' ||
                              (!['settings', 'financialYears', 'openingBalances'].includes(
                                  r.store,
                              ) &&
                                  !(r.store === 'business' && r.id === 'profile')),
                      )
                      .toArray();
        // Upload parties, items and banks before bills, then bills before returns or payments.
        const business = new Map((await db.business.toArray()).map((r) => [r.id, r]));
        const priority = (r: SyncRow) => {
            const value = r.store === 'business' ? business.get(r.id) : undefined;
            return value?.type === 'Document' ? '1' + value.date + value.created : '0';
        };
        pending.sort((a, b) => priority(a).localeCompare(priority(b)));
        const changes: Pending[] = [];

        for (const { store, id, revision, token } of pending.slice(0, 100)) {
            const value = (await db.table(store).get(id)) ?? null;

            changes.push({ store, id, revision, token, value });
        }

        return { info, changes };
    });
}

async function acknowledge(sent: Pending, result: Result) {
    const key = rowKey(sent.store, sent.id);
    const local = await db.syncRows.get(key);

    if (!local || local.state !== 'pending' || local.revision !== sent.revision) return;
    if (result.conflict) {
        if (local.token === sent.token)
            await db.syncRows.update(key, { state: 'conflict', remote: result });
    } else {
        // A concurrent edit must remain queued even when this upload succeeded.
        await db.syncRows.update(key, {
            revision: result.revision,
            state: local.token === sent.token ? 'clean' : 'pending',
        });
    }
}

export async function syncBook(role: Role = 'Admin') {
    for (let page = 0; page < 50; page++) {
        const snapshot = await batch(role);

        if (!snapshot) return;

        const { info, changes } = snapshot;
        const reply = await post({ book: info.book, cursor: info.cursor, changes });

        if (reply.book !== info.book) throw Error('ખાતાવહી બદલાઈ છે');

        const again = await db.transaction('rw', db.tables, async () => {
            const current = await db.syncInfo.get('book');

            if (!current?.enabled || current.cursor !== info.cursor) return false;
            for (const [index, result] of reply.results.entries())
                await acknowledge(changes[index], result);

            let cursor = current.cursor;

            for (const update of reply.updates) {
                cursor = update.revision;

                const local = await db.syncRows.get(rowKey(update.store, update.id));

                if (local && local.revision >= update.revision) continue;
                if (!local || local.state === 'clean') await applyRemote(update);
                else if (
                    local.state === 'conflict' &&
                    update.revision > (local.remote?.revision ?? 0)
                ) {
                    await db.syncRows.update(local.key, {
                        remote: { ...update, conflict: 'edited' },
                        token: uid(),
                    });
                }
            }

            const more = reply.more || changes.length === 100;

            await db.syncInfo.update(
                'book',
                more ? { cursor } : { cursor, lastSync: new Date().toISOString() },
            );

            return more;
        });

        if (!again) return;
    }
}
