import { cookies } from "next/headers";

// POST /api/report { type, targetId, reason, details } => adds the message or listing to the moderation queue
export async function POST(req) {
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to report content" }, { status: 401 });

    const body = await req.json();
    if (!["message", "listing"].includes(body.type) || !body.targetId || !body.reason) {
        return Response.json({ error: "Pick a reason for the report" }, { status: 400 });
    }

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(body),
    });

    // 404 = the listing or message was deleted before the report went through
    if (res.status === 404) return Response.json({ error: "That listing or message no longer exists" }, { status: 404 });
    if (!res.ok) return Response.json({ error: "Couldn't send the report. Please try again." }, { status: res.status });

    return Response.json({ ok: true }, { status: 201 });
}
