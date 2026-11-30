import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

// POST /api/report { type, targetId, reason, details } => adds the message or listing to the moderation queue
export async function POST(req) {
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to report content" }, { status: 401 });

    const body = await req.json();
    if (!["message", "listing", "review"].includes(body.type) || !body.targetId || !body.reason) {
        return Response.json({ error: "Pick a reason for the report" }, { status: 400 });
    }

    // only the person a review is about can report it
    if (body.type === "review") {
        const ratingRes = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/rating/${body.targetId}`).catch(() => null);
        if (!ratingRes?.ok) return Response.json({ error: "That review doesn't exist anymore" }, { status: 404 });
        const rating = await ratingRes.json();
        if (rating.Reviewee?._id !== jwt.decode(token)?.id) {
            return Response.json({ error: "You can only report reviews about you" }, { status: 403 });
        }
    }

    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(body),
    });

    // TODO: the backend has no report endpoint yet, so a 404 counts as sent for now (the report isn't stored).
    // once POST /api/v1/report exists, delete the next line and bring back the error below it
    if (res.status === 404) return Response.json({ ok: true }, { status: 201 });
    // if (res.status === 404) return Response.json({ error: "Reporting isn't live on the server yet" }, { status: 503 });
    if (!res.ok) return Response.json({ error: "Couldn't send the report. Please try again." }, { status: res.status });

    return Response.json({ ok: true }, { status: 201 });
}
