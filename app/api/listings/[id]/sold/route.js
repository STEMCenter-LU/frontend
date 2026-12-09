import { cookies } from 'next/headers';

// PUT: /api/listings/:id/sold { buyer } => the owner marks the listing sold to someone who messaged them about it
export async function PUT(req, { params }) {
    const { id } = await params;
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { buyer } = await req.json();
    if (!buyer) return Response.json({ error: 'Pick who bought it' }, { status: 400 });

    const res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing/${id}/sold`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ buyer }),
    }).catch(() => null);
    if (!res) return Response.json({ error: 'Listing service is unavailable' }, { status: 503 });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) return Response.json({ error: data.error || 'Couldn\'t mark it as sold' }, { status: res.status });

    return Response.json(data);
}
