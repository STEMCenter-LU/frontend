import { cookies } from 'next/headers';

// GET: /api/program?school=:id => list the programs of one school
// NOTE: guessed path, not confirmed with the account service team yet
export async function GET(req) {
    const token = (await cookies()).get('authToken')?.value;
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const school = new URL(req.url).searchParams.get('school');
    if (!school) return Response.json({ error: 'school is required' }, { status: 400 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/program?school=${encodeURIComponent(school)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    // error handle
    if (!res.ok) {
        const errorText = await res.text();
        return new Response(errorText, { status: res.status });
    }

    return Response.json(await res.json());
}
