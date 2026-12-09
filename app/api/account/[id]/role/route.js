import { cookies } from "next/headers";
import { USER_ROLES } from "@/types/user";

// PATCH /api/account/:id/role { role } => set a user's role (admin only, the service checks)
export async function PATCH(req, { params }) {
    const token = (await cookies()).get("authToken")?.value;
    if (!token) return Response.json({ error: "Log in to change roles" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (!USER_ROLES.includes(body.role)) {
        return Response.json({ error: "Choose student, moderator or admin" }, { status: 400 });
    }

    const { id } = await params;
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/${id}/role`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ role: body.role }),
        });
    } catch {
        return Response.json({ error: "The account service isn't reachable right now." }, { status: 503 });
    }
    if (!res.ok) return Response.json({ error: "Couldn't change the role. Try again." }, { status: res.status });

    return Response.json(await res.json());
}
