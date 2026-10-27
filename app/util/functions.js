import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";


// server only: fetch the signed-in user's account. returns the user object, or null if the call fails
export async function getUser(token) {
    // no token / bad token = not signed in. redirect throws, so nothing after it runs
    const payload = token ? jwt.decode(token) : null;
    if (!payload?.id) redirect("/login");

    // GET /api/v1/account => the user the bearer token belongs to. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
    } catch (err) {
        console.log(`getUser error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // jwt.decode doesn't check expiry, so an expired (1h) token only shows up here as a 401
    if (res.status === 401) redirect("/login");

    // error handle: user deleted or service error
    if (!res.ok) {
        console.log(`getUser error: ${await res.text()}`);
        return null;
    }

    // the service answers with the user itself (school and program populated)
    return await res.json();
}
