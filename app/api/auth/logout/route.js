import { cookies } from 'next/headers';

// POST: /api/auth/logout => jwt is stateless so the service has no logout, just drop the cookie
export async function POST() {
    const cookieStore = await cookies();
    cookieStore.delete('authToken');

    return Response.json({ message: 'User Logged Out' });
}
