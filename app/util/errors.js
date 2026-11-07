// services send errors as { error: "..." }, show just the message (or the raw text if it isn't json)
// its own file (not functions.js) so client components can import it without pulling in server code
export async function errorMessage(res) {
    // empty body (e.g. a crashed route) still needs a message, or nothing shows on the page
    const text = (await res.text()) || `Something went wrong (${res.status})`;
    try { return JSON.parse(text).error ?? text; } catch { return text; }
}
