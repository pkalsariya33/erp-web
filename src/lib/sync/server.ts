import { recordSchema, validateBook } from '../business';
import { Pool, type PoolClient } from 'pg';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { stores, type Change, type Result, type Reply } from './types';

const text = z.string().max(10000);
const id = z.string().min(1).max(200);
const money = z.number().int();
const schemas = {
    business: recordSchema,
    financialYears: z.object({
        id,
        label: text,
        start: text,
        end: text,
        active: z.boolean(),
        opening: money,
    }),
    settings: z.object({ id: z.literal('department'), value: text }),
    openingBalances: z.object({ id, yearId: id, amount: money }),
    ledgerAccounts: z.object({ id, name: text, code: text, category: text, opening: money }),
    cashBookTransactions: z.object({
        id,
        yearId: id,
        date: text,
        type: z.enum(['receipt', 'payment']),
        accountId: id,
        description: text,
        ref: z.string().max(500),
        amount: money.positive(),
        remarks: text.optional(),
        createdAt: text,
        updatedAt: text,
    }),
    auditLogs: z.object({ id, action: text, recordId: id, at: text }),
};
export const requestSchema = z.object({
    book: z.string().uuid().optional(),
    cursor: z.number().int().nonnegative(),
    changes: z
        .array(
            z
                .object({
                    store: z.enum(stores),
                    id,
                    revision: z.number().int().nonnegative(),
                    value: z.record(z.string(), z.unknown()).nullable(),
                })
                .refine((change) => {
                    if (change.value === null) return change.store === 'cashBookTransactions';

                    return (
                        change.value.id === change.id &&
                        schemas[change.store].safeParse(change.value).success
                    );
                }),
        )
        .max(100),
});

let pool: Pool | undefined;
let initialized = false;

async function ensureSchema(client: PoolClient) {
    await client.query(`
 CREATE TABLE IF NOT EXISTS khata_book (singleton boolean PRIMARY KEY CHECK(singleton), id uuid NOT NULL);
 CREATE TABLE IF NOT EXISTS khata_records (
 store text NOT NULL, id text NOT NULL, revision serial UNIQUE NOT NULL, value jsonb,
 PRIMARY KEY(store,id)
 );
 CREATE UNIQUE INDEX IF NOT EXISTS khata_ref ON khata_records
 ((value->>'yearId'),(value->>'type'),(value->>'ref'))
 WHERE store='cashBookTransactions' AND value->>'ref'<>'';
 `);
    await client.query('INSERT INTO khata_book VALUES(true,$1) ON CONFLICT DO NOTHING', [
        randomUUID(),
    ]);
}

async function apply(client: PoolClient, change: Change): Promise<Result> {
    const { store, id, revision, value } = change;
    const existing = await client.query(
        'SELECT revision,value,value IS NOT DISTINCT FROM $3::jsonb AS identical FROM khata_records WHERE store=$1 AND id=$2',
        [store, id, value],
    );
    const current = existing.rows[0];
    const remote = { store, id, revision: current?.revision ?? 0, value: current?.value ?? null };
    // Identical retries are safe even if the previous response was lost.
    if (current?.identical) return remote;
    if (remote.revision !== revision || (current && store === 'auditLogs'))
        return { ...remote, conflict: 'edited' };
    if (store === 'cashBookTransactions' && value?.ref) {
        const duplicate = await client.query(
            `SELECT 1 FROM khata_records WHERE store='cashBookTransactions' AND id<>$1 AND value->>'yearId'=$2 AND value->>'type'=$3 AND value->>'ref'=$4`,
            [id, value.yearId, value.type, value.ref],
        );

        if (duplicate.rowCount) return { ...remote, conflict: 'duplicate' };
    }

    const saved = await client.query(
        `INSERT INTO khata_records(store,id,value) VALUES($1,$2,$3)
 ON CONFLICT(store,id) DO UPDATE SET value=excluded.value,revision=excluded.revision RETURNING revision`,
        [store, id, value],
    );

    return { ...change, revision: saved.rows[0].revision };
}

export async function exchange(input: z.infer<typeof requestSchema>): Promise<Reply | null> {
    pool ??= new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 4,
        connectionTimeoutMillis: 5000,
    });

    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        // Serialize writers so an earlier revision never commits after a later cursor.
        await client.query('SELECT pg_advisory_xact_lock(918273645)');
        if (!initialized) await ensureSchema(client);

        const book = (await client.query('SELECT id FROM khata_book')).rows[0].id;

        if (input.book !== book && (input.book || input.changes.length || input.cursor)) {
            await client.query('ROLLBACK');

            return null;
        }

        const results: Result[] = [];

        for (const change of input.changes) results.push(await apply(client, change as Change));

        if (input.changes.some((change) => change.store === 'business')) {
            const { rows } = await client.query(
                "SELECT value FROM khata_records WHERE store='business'",
            );
            validateBook(rows.map((row) => recordSchema.parse(row.value)));
        }
        const updates = input.book
            ? (
                  await client.query(
                      'SELECT store,id,revision,value FROM khata_records WHERE revision>$1 ORDER BY revision LIMIT 201',
                      [input.cursor],
                  )
              ).rows
            : [];

        await client.query('COMMIT');
        initialized = true;

        return { book, results, updates: updates.slice(0, 200), more: updates.length > 200 };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
