import { cookies } from 'next/headers';

export async function POST(req) {
    const cookieStore = await cookies();
    const token = cookieStore.get('authToken')?.value;

    if (!token) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const baseUrl = process.env.ACCOUNT_SERVICE_URL?.replace(/\/+$/, '');
    const targetUrl = `${baseUrl}/api/v1/rating`;

    console.log('RATING PROXY HIT:', { targetUrl, body, hasToken: Boolean(token) });

    if (!baseUrl) {
        return Response.json({ error: 'Missing ACCOUNT_SERVICE_URL' }, { status: 500 });
    }

    const res = await fetch(targetUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
    });

    const rawText = await res.text();
    console.log('UPSTREAM RESPONSE:', res.status, rawText);

    if (!res.ok) {
        return Response.json(
            {
                error: rawText || 'Upstream request failed',
                upstreamStatus: res.status,
                targetUrl,
            },
            { status: res.status }
        );
    }

    return Response.json(JSON.parse(rawText), { status: 201 });
}