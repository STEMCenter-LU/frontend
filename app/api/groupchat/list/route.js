import { cookies } from 'next/headers';

export async function GET(req) {
    const token = (await cookies()).get('authToken')?.value;
    if (!token) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const baseUrl = (process.env.ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc').replace(/\/+$/, '');
    const { searchParams } = new URL(req.url);
    const page = searchParams.get('page') || '1';

    const res = await fetch(`${baseUrl}/api/v1/groupchat/list?page=${encodeURIComponent(page)}`, {
        headers: { 'Authorization': `Bearer ${token}` },
        cache: 'no-store',
    });

    const text = await res.text();
    return new Response(text, {
        status: res.status,
        headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/json' },
    });
}