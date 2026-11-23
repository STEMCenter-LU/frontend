import { cookies } from 'next/headers';

export async function POST(req, { params }) {
    const { id } = await params;
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const baseUrl = (process.env.ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc').replace(/\/+$/, '');

    const res = await fetch(`${baseUrl}/api/v1/groupchat/${id}/send`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
    });

    const text = await res.text();
    return new Response(text, { 
        status: res.status, 
        headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/json' } 
    });
}