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

// server only: fetch every user (ADMIN). returns the array, or null if the call fails or the user isn't an admin
export async function getUsers(token) {
    // no token / bad token = not signed in. redirect throws, so nothing after it runs
    const payload = token ? jwt.decode(token) : null;
    if (!payload?.id) redirect("/login");

    // GET /api/v1/account/all => every user. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/all`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
    } catch (err) {
        console.log(`getUsers error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // expired token only shows up here as a 401
    if (res.status === 401) redirect("/login");

    // error handle: 403 (not an admin) or service error
    if (!res.ok) {
        console.log(`getUsers error: ${await res.text()}`);
        return null;
    }

    // the service answers with a plain array of users
    return await res.json();
}

// server only: fetch one user by id. returns the user, or null if they're missing or the call fails
export async function getUserById(id, token) {
    // the service needs a signed in user for this too. redirect throws, so nothing after it runs
    const payload = token ? jwt.decode(token) : null;
    if (!payload?.id) redirect("/login");

    // GET /api/v1/account/:id => that user. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/${id}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
    } catch (err) {
        console.log(`getUserById error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // expired token only shows up here as a 401
    if (res.status === 401) redirect("/login");

    // error handle: 404 (no user with that id) or service error
    if (!res.ok) {
        console.log(`getUserById error: ${await res.text()}`);
        return null;
    }

    // the service answers with the user itself
    return await res.json();
}


// keeps the listings whose title or description contains the search keyword (any case). no keyword = all of them
// the listing service has no search filter yet, so the matching happens here
export function filterListings(listings, search) {
    const keyword = (search ?? "").trim().toLowerCase();
    if (!keyword) return listings;

    return listings.filter((listing) =>
        listing.title?.toLowerCase().includes(keyword) ||
        listing.descriptionText?.toLowerCase().includes(keyword)
    );
}

// server only: fetch every listing, or only the ones matching search. returns the array (each Owner populated), or null if the call fails
// GET /api/v1/listing is public, so no token is needed. no paging or filters on the service yet
export async function getListings(search) {
    // fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing`);
    } catch (err) {
        console.log(`getListings error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // error handle: service error
    if (!res.ok) {
        console.log(`getListings error: ${await res.text()}`);
        return null;
    }

    // the service answers with a plain array of listings
    return filterListings(await res.json(), search);
}

// server only: fetch one listing by id. returns the listing (Owner populated), or null if it's missing or the call fails
export async function getListing(id) {
    // GET /api/v1/listing/:id is public too. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listing/${id}`);
    } catch (err) {
        console.log(`getListing error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // error handle: 404 (no listing with that id) or service error
    if (!res.ok) {
        console.log(`getListing error: ${await res.text()}`);
        return null;
    }

    // the service answers with the listing itself
    return await res.json();
}
