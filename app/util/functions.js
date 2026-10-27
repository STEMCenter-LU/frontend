import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";


// server only: fetch the signed-in user's account. returns the user object, or null if the call fails
export async function getUser(token) {
    // no token / bad token = not signed in. redirect throws, so nothing after it runs
    const payload = token ? jwt.decode(token) : null;
    if (!payload?.id) redirect("/login");

    // ask the account service for this user's details
    const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/${payload.id}`, {
        headers: { "Authorization": `Bearer ${token}` }
    });

    // error handle: user not found or service down
    if (!res.ok) {
        console.log(`getUser error: ${await res.text()}`);
        return null;
    }

    // TODO: confirm the response shape with the account service, this handles { user } or the user itself
    const data = await res.json();
    return data.user ?? data;
}
