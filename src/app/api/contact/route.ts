import { z } from 'zod';
import { getPool } from '@/lib/pool';
import { topics } from '../../(public)/contact/topics';
const enquiry = z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254),
    phone: z.string().regex(/^[6-9]\d{9}$/),
    topic: z.enum(topics),
    message: z.string().trim().min(1).max(3000),
});
export async function POST(req: Request) {
    if (
        !req.headers.get('content-type')?.startsWith('application/json') ||
        Number(req.headers.get('content-length')) > 24000
    )
        return new Response(null, { status: 400 });
    const result = enquiry.safeParse(await req.json().catch(() => null));
    if (!result.success) return new Response(null, { status: 400 });
    const { name, email, phone, topic, message } = result.data;
    try {
        const db = getPool();
        await db.query(
            'CREATE TABLE IF NOT EXISTS erp_enquiries (id bigserial PRIMARY KEY, name text NOT NULL,email text NOT NULL,phone text NOT NULL,topic text NOT NULL,message text NOT NULL,created_at timestamptz NOT NULL DEFAULT now())',
        );
        const saved = await db.query(
            "INSERT INTO erp_enquiries(name,email,phone,topic,message) SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS (SELECT 1 FROM erp_enquiries WHERE phone=$3 AND created_at>now()-interval '30 seconds')",
            [name, email, phone, topic, message],
        );
        return new Response(null, { status: saved.rowCount ? 201 : 429 });
    } catch {
        return new Response(null, { status: 503 });
    }
}
