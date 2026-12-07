import { cookies } from 'next/headers';

// POST: /api/listings/upload => upload an image file to the listing service
// expects multipart/form-data with an `image` field; returns the backend response
export async function POST(req) {
    const formData = await req.formData();
    const image = formData.get('image');

    if (!image || typeof image === 'string') {
        return Response.json({ error: 'An image file is required' }, { status: 400 });
    }

    const token = (await cookies()).get('authToken')?.value;
    if (!token) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const outboundFormData = new FormData();
    outboundFormData.append('image', image);

    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: outboundFormData
        });
    } catch (err) {
        console.log(`Upload error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Listing service is unavailable. Is it running?' }, { status: 503 });
    }

    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Upload error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json(), { status: res.status });
}