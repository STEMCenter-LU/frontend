// POST: /api/auth/reset-password => set a new password using the token from the reset email
// body: { token, newPassword }
export async function POST(req) {
    const body = await req.json();
    const payload = {
        token: body.token,
        newPassword: body.newPassword ?? body.password,
    };

    // fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/auth/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (err) {
        console.log(`Reset password error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return Response.json({ error: 'Account service is unavailable. Is it running?' }, { status: 503 });
    }

    // error handle: bad / expired token or service error
    if (!res.ok) {
        const errorText = await res.text();
        console.log(`Reset password error: ${errorText}`);
        return new Response(errorText, { status: res.status });
    }

    return Response.json({ success: true });
}