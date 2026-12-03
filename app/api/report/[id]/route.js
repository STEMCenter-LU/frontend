import { cookies } from "next/headers";

// PATCH /api/report/:id { action } => dismiss or remove the reported content. closes every open report on it
export async function PATCH(req, { params }) {
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to review reports" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (!["dismiss", "remove"].includes(body.action)) {
        return Response.json({ error: "Choose dismiss or remove" }, { status: 400 });
    }

    const { id } = await params;
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/report/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ action: body.action }),
        });
    } catch {
        return Response.json({ error: "The report service isn't reachable right now." }, { status: 503 });
    }
    if (!res.ok) return Response.json({ error: "Couldn't update the report. Try again." }, { status: res.status });

    return Response.json(await res.json());
}
