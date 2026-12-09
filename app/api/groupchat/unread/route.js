import { cookies } from "next/headers";

// GET /api/groupchat/unread => { total, chats: [{ _id, title, unreadCount }] } for the chats with new messages
export async function GET() {
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to see your chats" }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/groupchat/unread`, {
        headers: { "Authorization": `Bearer ${token}` },
        cache: "no-store",
    }).catch(() => null);

    // TODO: the backend has no unread endpoint yet, so a 404 counts as "nothing new" for now
    if (res?.status === 404) return Response.json({ total: 0, chats: [] });
    if (!res?.ok) return Response.json({ error: "Couldn't check for new messages" }, { status: res?.status || 502 });

    const data = await res.json();
    return Response.json({ total: data.total || 0, chats: data.chats || [] });
}
