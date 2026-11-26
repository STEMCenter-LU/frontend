import { cookies } from 'next/headers';

// GET: /api/school => list every school
// NOTE: guessed path, not confirmed with the account service team yet
export async function GET() {
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/school`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}
