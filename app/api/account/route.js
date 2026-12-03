import { cookies } from 'next/headers';

// GET: /api/account => fetch the logged in user
export async function GET() {
    // get jwt from cookie, pass it to the service as a bearer token
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}

// POST: /api/account => update the logged in user's settings
// NOTE: planned in ACCOUNT.md but not built in the account service yet
// body (from /profile/edit): { avatarUrl, startStudyYear, endStudyYear, school, program }
export async function POST(req) {
    // get request body
    const body = await req.json();

    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Account update error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}
