import { cookies } from 'next/headers';

// sends one request to /api/v1/listing/:id on the listing service. fetch throws if the service isn't running at all
async function forward(id, options) {
    try {
        return await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing/${id}`, options);
    } catch (err) {
        console.log(`Listing error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }
}

const unavailable = () => Response.json({ error: 'Listing service is unavailable. Is it running?' }, { status: 503 });

// GET: /api/listings/:id => a single listing, Owner populated
export async function GET(req, { params }) {
    // read id from url params
    const { id } = await params;

    const res = await forward(id);
    if (!res) return unavailable();

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}

// PUT: /api/listings/:id => edit a listing (its owner or an admin)
// body: any of { title, descriptionText, imageUrl, price, quantity }
export async function PUT(req, { params }) {
    const { id } = await params;
    const body = await req.json();

    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await forward(id, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
    });
    if (!res) return unavailable();

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Update listing error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    // the updated listing
    return Response.json(await res.json());
}

// DELETE: /api/listings/:id => delete a listing (its owner or an admin)
export async function DELETE(req, { params }) {
    const { id } = await params;

    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await forward(id, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res) return unavailable();

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return new Response(null, { status: 204 });
}
