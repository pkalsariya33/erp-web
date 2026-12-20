import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { roles } from '@/lib/access';
import { current, enabled, users, login, logout, cookie, addUser } from '@/lib/session';
const attempts = new Map<string, { until: number; count: number }>();
const credentials = z.object({
    email: z.email().max(254).toLowerCase(),
    password: z.string().min(12).max(128),
});
const registration = credentials.extend({
    name: z.string().trim().min(1).max(100),
    role: z.enum(roles),
});
export async function POST(req: NextRequest) {
    const fail = (status: number) => new Response(null, { status });
    const secure =
        req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
    if (!secure && !['127.0.0.1', 'localhost'].includes(req.nextUrl.hostname)) return fail(403);
    if (
        req.headers.get('x-khata') !== 'access' ||
        !['same-origin', 'none', null].includes(req.headers.get('sec-fetch-site')) ||
        Number(req.headers.get('content-length')) > 8192
    )
        return fail(403);
    const body = await req.json().catch(() => null);
    const active = await enabled();
    const user = await current(req);
    const reply = (data: unknown) =>
        NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
    if (body?.action === 'status') return reply({ active, user });
    if (body?.action === 'logout') {
        await logout(req);
        const r = reply({});
        r.cookies.delete(cookie);
        return r;
    }
    if (body?.action === 'list') return user?.role === 'Admin' ? reply(await users()) : fail(403);
    const parsed = credentials.safeParse(body);
    if (!parsed.success) return fail(400);
    const { email, password } = parsed.data;
    if (body.action === 'add') {
        const input = registration.safeParse(body);
        if (!input.success) return fail(400);
        if (
            active
                ? user?.role !== 'Admin'
                : !process.env.SYNC_KEY ||
                  body.setup !== process.env.SYNC_KEY ||
                  body.role !== 'Admin'
        )
            return fail(403);
        try {
            await addUser(
                { role: input.data.role, name: input.data.name, email },
                password,
                !active,
            );
        } catch (e) {
            return fail((e as NodeJS.ErrnoException).code === 'EEXIST' ? 409 : 500);
        }
        if (active) return reply({});
    } else if (body.action !== 'login' || !active) return fail(403);
    const now = Date.now();
    for (const [key, v] of attempts) if (v.until < now) attempts.delete(key);
    const bucket = attempts.get(email) ?? { until: now + 60000, count: 0 };
    if (++bucket.count > 8 || attempts.size > 1000) return fail(429);
    attempts.set(email, bucket);
    const token = await login(email, password);
    if (!token) return fail(401);
    attempts.delete(email);
    const response = reply({});
    response.cookies.set(cookie, token, {
        secure,
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        maxAge: 28800,
    });
    return response;
}
