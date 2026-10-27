import { cookies } from 'next/headers';

// GET: /api/account/:id => fetch a single user
export async function GET(req, { params }) {
    // read id from url params
    const { id } = await params;

    // the service needs a signed in user for this too
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // call get with id on the account service
    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    // return user in json
    return Response.json(await res.json());
}

// DELETE: /api/account/:id => delete a user account (ADMIN)
export async function DELETE(req, { params }) {
    // read id from url params
    const { id } = await params;

    // get jwt from cookie, pass it to the service as a bearer token
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return new Response(null, { status: 204 });
}
