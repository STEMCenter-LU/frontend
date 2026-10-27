// GET: /api/auth/verify-email/:token => confirm email from the link sent at register
// NOTE: planned in ACCOUNT.md but not built in the account service yet
export async function GET(req, { params }) {
    // read token from url params
    const { token } = await params;

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/auth/verify-email/${token}`);

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}
