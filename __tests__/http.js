export const LISTING_SERVICE = "http://listing.test";
export const ACCOUNT_SERVICE = "http://account.test";

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function textResponse(text, status) {
  return new Response(text, { status });
}

export function jsonRequest(url, body, method = "POST") {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function routeParams(id) {
  return { params: Promise.resolve({ id }) };
}
