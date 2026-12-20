import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { exchange, requestSchema } from '@/lib/sync/server';
import { current, enabled } from '@/lib/session';

const cookie = 'khata_session';

function matches(actual: string, expected: string) {
    const a = Buffer.from(actual),
        b = Buffer.from(expected);

    return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
    const fail = (status: number) => new Response(null, { status });
    const key = process.env.SYNC_KEY;

    if (!process.env.DATABASE_URL || !key || key.length < 32) return fail(503);
    if (
        request.headers.get('x-khata') !== 'sync' ||
        request.headers.get('sec-fetch-site') === 'cross-site'
    )
        return fail(403);

    const secure =
        request.nextUrl.protocol === 'https:' ||
        request.headers.get('x-forwarded-proto') === 'https';

    if (!secure && !['localhost', '127.0.0.1'].includes(request.nextUrl.hostname)) return fail(403);

    const session = createHmac('sha256', key).update('khata-session-v1').digest('hex');
    const pairing = request.headers.get('authorization');

    if (
        pairing
            ? !matches(pairing, 'Bearer ' + key)
            : !matches(request.cookies.get(cookie)?.value ?? '', session)
    )
        return fail(401);
    if (Number(request.headers.get('content-length')) > 4_000_000) return fail(413);

    const body = await request.json().catch(() => null);
    if (await enabled()) {
        const user = await current(request);
        if (!user) return fail(401);
        if (user.role !== 'Admin' && (pairing || body?.disconnect)) return fail(403);
        if (user.role === 'Viewer' && body?.changes?.length) return fail(403);
        if (
            user.role === 'Accountant' &&
            Array.isArray(body?.changes) &&
            body.changes.some(
                (c: { store?: string; id?: string; value?: { type?: string } }) =>
                    ['settings', 'financialYears', 'openingBalances'].includes(c?.store ?? '') ||
                    (c?.store === 'business' &&
                        (c.id === 'profile' || c.value?.type === 'Business profile')),
            )
        )
            return fail(403);
    }

    if (body?.disconnect) {
        const response = NextResponse.json({});

        response.cookies.set(cookie, '', { path: '/api/sync', maxAge: 0 });

        return response;
    }

    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) return fail(400);
    try {
        const reply = await exchange(parsed.data);

        if (!reply) return fail(409);

        const response = NextResponse.json(reply, { headers: { 'Cache-Control': 'no-store' } });

        if (pairing)
            response.cookies.set(cookie, session, {
                httpOnly: true,
                sameSite: 'strict',
                secure,
                path: '/api/sync',
                maxAge: 2592000,
            });

        return response;
    } catch {
        return fail(503);
    }
}
