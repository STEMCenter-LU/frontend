// POST: /api/auth/register => create a new account
// NOTE: planned in ACCOUNT.md but not built in the account service yet
export async function POST(req) {
    // read request body as json
    const body = await req.json();

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    // api call fails
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Register error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json(), { status: res.status });
}
