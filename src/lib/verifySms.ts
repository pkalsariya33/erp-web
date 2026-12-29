import type { Pool } from 'pg';

export async function verifySms(
    pool: Pool,
    destination: string,
    code?: string,
    channel: 'sms' | 'email' = 'sms',
    purpose: 'login' | 'reset' | 'contacts' | 'customer' = 'login',
) {
    const {
        TWILIO_ACCOUNT_SID: account,
        TWILIO_AUTH_TOKEN: token,
        TWILIO_VERIFY_SERVICE_SID: loginService,
    } = process.env;
    const services = {
        login: loginService,
        reset: process.env.TWILIO_RESET_SERVICE_SID,
        contacts: process.env.TWILIO_CONTACT_SERVICE_SID,
        customer: process.env.TWILIO_CUSTOMER_SERVICE_SID,
    };
    const service = services[purpose];
    if (Object.values(services).filter((v) => v === service).length > 1) return 503;
    const to = channel === 'email' ? destination : '+91' + destination;
    const mobile = purpose + ':' + to;
    if (!account || !token || !service) return 503;
    // Persistent quotas shared by all serverless instances. Bound total SMS costs too.
    for (const [bucket, seconds, limit] of code
        ? ([[mobile + ':check', 600, 8]] as const)
        : ([
              [mobile + ':send', 60, 1],
              [mobile + ':hour', 3600, 5],
              ['total', 3600, 100],
          ] as const)) {
        const result = await pool.query(
            `INSERT INTO erp_sms_limits AS l (bucket,expires,hits)
             VALUES ($1,now()+$2::int*interval '1 second',1)
             ON CONFLICT (bucket) DO UPDATE SET
               expires=CASE WHEN l.expires<=now() THEN excluded.expires ELSE l.expires END,
               hits=CASE WHEN l.expires<=now() THEN 1 ELSE l.hits+1 END
             WHERE l.expires<=now() OR l.hits<$3 RETURNING hits`,
            [bucket, seconds, limit],
        );
        if (!result.rowCount) return 429;
    }
    const endpoint = code ? 'VerificationCheck' : 'Verifications';
    try {
        const response = await fetch(
            'https://verify.twilio.com/v2/Services/' + encodeURIComponent(service) + '/' + endpoint,
            {
                method: 'POST',
                redirect: 'error',
                signal: AbortSignal.timeout(10000),
                headers: {
                    Authorization: 'Basic ' + Buffer.from(account + ':' + token).toString('base64'),
                },
                body: new URLSearchParams({
                    To: to,
                    ...(code ? { Code: code } : { Channel: channel }),
                }),
            },
        );
        if (response.status === 429) return 429;
        if (!response.ok) return code && [400, 404].includes(response.status) ? 401 : 503;
        const data = await response.json();
        if (data.to !== to || data.status !== (code ? 'approved' : 'pending'))
            return code ? 401 : 503;
        return 200;
    } catch {
        return 503;
    }
}
