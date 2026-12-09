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


// the listing service url, with ?q= when there is a search keyword
// the service matches q against title, description and tags (any case). no keyword = every listing
// the service only sends 10 listings unless we pass ?limit=, and 100 is the most it allows (no pagination yet)
// sold listings are left out unless all is true (profiles and my listings still show them)
export function listingsUrl(search, all = false) {
    const params = new URLSearchParams({ limit: "100" });
    const keyword = (search ?? "").trim();
    if (keyword) params.set("q", keyword);
    if (all) params.set("status", "all");
    return `${process.env.LISTING_SERVICE_URL}/api/v1/listing?${params}`;
}

// server only: fetch every listing, or only the ones matching search. returns the array (each Owner populated), or null if the call fails
// GET /api/v1/listing is public, so no token is needed. the service does the searching
export async function getListings(search, { all = false } = {}) {
    // fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(listingsUrl(search, all));
    } catch (err) {
        console.log(`getListings error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // error handle: service error
    if (!res.ok) {
        console.log(`getListings error: ${await res.text()}`);
        return null;
    }

    // the service answers with a plain array of listings, already filtered by the search
    return await res.json();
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

// server only: the people who messaged the owner about a listing, as users. these are who it can be marked sold to
// the chat list is paged 10 at a time, so keep asking until there are no more
export async function getListingBuyers(listingId, token) {
    const chats = [];
    for (let page = 1; ; page++) {
        const res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/groupchat/list?page=${page}`, {
            headers: { "Authorization": `Bearer ${token}` },
            cache: "no-store",
        }).catch(() => null);
        if (!res?.ok) break;
        const data = await res.json();
        chats.push(...data.chats);
        if (!data.hasMore) break;
    }

    // whoever started the chat is the one asking to buy
    const buyerIds = chats.filter((chat) => chat.listing === listingId).map((chat) => chat.creator);
    const buyers = await Promise.all(buyerIds.map((id) => getUserById(id, token)));
    return buyers.filter(Boolean);
}

// true if the token's roles include moderator or admin. decode only: the services check the token themselves, this just picks what the page shows
export function isModerator(token) {
    const roles = token ? jwt.decode(token)?.roles : null;
    return Array.isArray(roles) && (roles.includes("moderator") || roles.includes("admin"));
}

// true if the token's roles include admin. decode only, same as isModerator
export function isAdmin(token) {
    const roles = token ? jwt.decode(token)?.roles : null;
    return Array.isArray(roles) && roles.includes("admin");
}

// server only: fetch reports for the moderation queue. status is "open" or "resolved" (dismissed + removed)
// returns the array, or null if the service is unreachable, the endpoint isn't deployed (404) or the call fails
export async function getReports(token, status = "open") {
    // no token / bad token = not signed in. redirect throws, so nothing after it runs
    const payload = token ? jwt.decode(token) : null;
    if (!payload?.id) redirect("/login");

    // GET /api/v1/report?status= => reports, newest first. fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/report?status=${status}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
    } catch (err) {
        console.log(`getReports error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return null;
    }

    // expired token only shows up here as a 401
    if (res.status === 401) redirect("/login");

    // error handle: 403 (not a moderator), 404 (endpoint not deployed yet) or service error
    if (!res.ok) {
        console.log(`getReports error: ${res.status} ${await res.text()}`);
        return null;
    }

    return await res.json();
}
