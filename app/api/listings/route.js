import { cookies } from 'next/headers';
import { filterListings } from '@/app/util/functions';

// GET: /api/listings?search=... => every listing (or the ones matching search), each with its Owner populated
export async function GET(req) {
    // fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing`);
    } catch (err) {
        console.log(`Listings error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Listing service is unavailable. Is it running?' }, { status: 503 });
    }

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    // the service has no search filter yet, so the keyword is matched here
    const search = req.nextUrl.searchParams.get('search');
    return Response.json(filterListings(await res.json(), search));
}

// POST: /api/listings => create a listing as the signed in user
// body: { title, descriptionText, imageUrl, price, quantity? }. the owner comes from the token
export async function POST(req) {
    // get request body
    const body = await req.json();

    // get jwt from cookie, pass it to the service as a bearer token
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(body)
        });
    } catch (err) {
        console.log(`Create listing error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Listing service is unavailable. Is it running?' }, { status: 503 });
    }

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Create listing error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    // 201 { message }, the service doesn't send the new listing back
    return Response.json(await res.json(), { status: res.status });
}
