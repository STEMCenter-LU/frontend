import { cookies } from 'next/headers';

// POST: /api/auth/register => create a new account
// body: { email, password, firstName, lastName, startStudyYear, endStudyYear }. the school comes from the email domain
export async function POST(req) {
    // read request body as json
    const body = await req.json();

    // fetch throws if the service isn't running at all
    let res;
    try {
        const accountUrl = 'https://lamp.vops.cc/api/v1/account/auth/register';
        res = await fetch(accountUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
    } catch (err) {
        console.log(`Register error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Account service is unavailable. Is it running?' }, { status: 503 });
    }

    // api call fails
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Register error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    // register answers like login ({ message, id, token }), so the new user is signed in straight away
    const { message, id, token } = await res.json();
    const cookieStore = await cookies();
    cookieStore.set('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 // matches the 1h jwt expiry
    });

    return Response.json({ success: true, message, id }, { status: res.status });
}
