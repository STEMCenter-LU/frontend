import { cookies } from 'next/headers';

// POST: /api/auth/login => log in through the account service
export async function POST(req) {
    // get credentials from form request
    const body = await req.json();

    // try authenticating user in the account service. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
    } catch (err) {
        console.log(`Login error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Account service is unavailable. Is it running?' }, { status: 503 });
    }

    // evaluate response
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Login error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    // the service returns the jwt in the body, not as a cookie, so save it in an HttpOnly cookie here
    const { id, token } = await res.json();
    const cookieStore = await cookies();
    cookieStore.set('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 // matches the 1h jwt expiry
    });

    return Response.json({ success: true, id });
}
