import { cookies } from 'next/headers';

export async function POST(req) {
    const token = (await cookies()).get('authToken')?.value;
    if (!token) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/rating`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json(), { status: 201 });
}