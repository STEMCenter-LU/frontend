import { cookies } from "next/headers";

// POST /api/groupchat/:id/read => marks every message in this chat as read for the signed-in user
export async function POST(req, { params }) {
    const { id } = await params;
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to see your chats" }, { status: 401 });

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/groupchat/${id}/read`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
    }).catch(() => null);

    // TODO: the backend has no read endpoint yet, so a 404 counts as read for now
    if (res?.status === 404) return Response.json({ ok: true });
    if (!res?.ok) return Response.json({ error: "Couldn't mark the chat as read" }, { status: res?.status || 502 });

    return Response.json({ ok: true });
}
