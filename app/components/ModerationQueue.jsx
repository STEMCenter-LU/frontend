"use client"; // needs state and the dialog element, so this runs in the browser

import { useRef, useState } from "react";
import Link from "next/link";
import { button } from "@/app/util/styles";

const fullName = (u) => (u ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() : "");

// "2h ago" for recent things, a date after a week. now comes from the server so the prerender and the browser agree
function timeAgo(date, now) {
    const mins = Math.floor((now - new Date(date).getTime()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (mins < 60 * 24) return `${Math.floor(mins / 60)}h ago`;
    if (mins < 60 * 24 * 7) return `${Math.floor(mins / 60 / 24)}d ago`;
    return new Date(date).toLocaleDateString();
}

// one case = one listing or message plus every report against it. key is type:targetId so a listing and a message can never collide
function groupCases(reports) {
    const map = new Map();
    for (const r of reports) {
        const key = `${r.type}:${r.targetId}`;
        if (!map.has(key)) map.set(key, { key, type: r.type, targetId: r.targetId, target: r.target, reports: [] });
        map.get(key).reports.push(r);
    }
    return [...map.values()];
}

// "Spam or scam ×2, Other ×1"
function reasonSummary(reports) {
    const counts = {};
    for (const r of reports) counts[r.reason] = (counts[r.reason] ?? 0) + 1;
    return Object.entries(counts).map(([reason, n]) => (n > 1 ? `${reason} ×${n}` : reason)).join(", ");
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// short label for a case in the list: the listing title or the start of the message
function caseTitle(c) {
    if (!c.target) return c.type === "listing" ? "Deleted listing" : "Deleted message";
    if (c.type === "listing") return c.target.title;
    return `"${c.target.content.length > 60 ? `${c.target.content.slice(0, 60)}…` : c.target.content}"`;
}

// the reported content, shown the way the reporter saw it
function Evidence({ type, target }) {
    if (!target) return <p className="text-muted">This {type} has been deleted.</p>;

    if (type === "message") {
        return (
            <div className="w-fit max-w-[85%] rounded-lg border bg-background p-3 text-foreground shadow-sm">
                <p className="mb-1 text-xs font-bold text-primary">{fullName(target.author)}</p>
                <p className="break-words whitespace-pre-wrap text-sm">{target.content}</p>
                <p className="mt-1 text-right text-[10px] text-muted">
                    {new Date(target.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </p>
            </div>
        );
    }

    return (
        <div className="flex gap-4">
            {target.imageUrl
                ? <img src={target.imageUrl} alt={target.title} className="h-28 w-28 shrink-0 rounded-md border object-cover" />
                : <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-md border bg-background text-sm text-muted">No image</div>}
            <div className="flex min-w-0 flex-col gap-1">
                <p className="break-words font-medium">{target.title}</p>
                <p>{target.price > 0 ? `$${Number(target.price).toFixed(2)}` : "Free"}</p>
                <p className="text-sm text-muted">Posted by {fullName(target.Owner)}</p>
                <Link href={`/listings/${target._id}`} target="_blank" className="text-sm text-primary underline">Open the listing</Link>
            </div>
        </div>
    );
}

export default function ModerationQueue({ open, resolved, now }) {
    // null from the server = the report service couldn't be reached
    const unreachable = open === null;
    const [openReports, setOpenReports] = useState(open ?? []);
    const [resolvedReports, setResolvedReports] = useState(resolved ?? []);
    const [tab, setTab] = useState("open");
    const [selectedKey, setSelectedKey] = useState(null);
    const [showDetail, setShowDetail] = useState(false); // small screens show the list or the detail, never both
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(""); // the aria-live status line
    const [failed, setFailed] = useState(false);
    const dialogRef = useRef(null);

    const cases = groupCases(openReports);
    // nothing picked yet = the first case, so wide screens always show a detail
    const selected = cases.find((c) => c.key === selectedKey) ?? cases[0];
    const noun = selected?.type === "message" ? "message" : "listing";

    function pick(key) {
        setSelectedKey(key);
        setShowDetail(true);
        setMessage("");
    }

    // closes every report on the case, then moves on to the next one
    async function act(action) {
        setBusy(true);
        setFailed(false);
        setMessage("");

        let res = null;
        try {
            res = await fetch(`/api/report/${selected.reports[0]._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action }),
            });
        } catch {
            // network error, handled below
        }
        setBusy(false);

        if (!res?.ok) {
            setFailed(true);
            setMessage(action === "remove" ? `Couldn't remove the ${noun}. Try again.` : "Couldn't dismiss the reports. Try again.");
            return;
        }

        // the case leaves Open and shows up on top of Resolved. we don't know our own name here, so it says "you"
        const status = action === "remove" ? "removed" : "dismissed";
        const resolvedAt = new Date().toISOString();
        const done = selected.reports.map((r) => ({ ...r, status, byYou: true, updatedAt: resolvedAt }));
        const index = cases.findIndex((c) => c.key === selected.key);
        const next = cases[index + 1] ?? cases[index - 1];

        setOpenReports(openReports.filter((r) => `${r.type}:${r.targetId}` !== selected.key));
        setResolvedReports([...done, ...resolvedReports]);
        setSelectedKey(next?.key ?? null);
        setShowDetail(false);
        setMessage(action === "remove" ? `${noun === "message" ? "Message" : "Listing"} removed` : "Reports dismissed");
    }

    async function confirmRemove() {
        dialogRef.current.close();
        await act("remove");
    }

    const tabClass = (name) => `rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tab === name ? "bg-primary text-on-primary" : "text-foreground hover:bg-background"}`;

    return (
        <div className="mx-auto max-w-7xl p-4">
            <div className="mb-4 flex items-center justify-between gap-2">
                <h1 className="text-xl font-bold">Moderation</h1>
                <div className="flex gap-1" role="group" aria-label="Report status">
                    <button type="button" onClick={() => setTab("open")} aria-pressed={tab === "open"} className={tabClass("open")}>Open ({cases.length})</button>
                    <button type="button" onClick={() => setTab("resolved")} aria-pressed={tab === "resolved"} className={tabClass("resolved")}>Resolved</button>
                </div>
            </div>

            <p aria-live="polite" className={`mb-3 min-h-5 text-sm ${failed ? "text-danger" : "text-muted"}`}>{message}</p>

            {unreachable && <p className="rounded-md border bg-surface p-4 text-muted">The report service isn&apos;t reachable right now. Try again in a few minutes.</p>}

            {!unreachable && tab === "resolved" && (
                resolvedReports.length === 0
                    ? <p className="rounded-md border bg-surface p-4 text-muted">Nothing has been resolved yet.</p>
                    // one row per report, no grouping
                    : <ul className="flex flex-col gap-2">
                        {resolvedReports.map((r) => {
                            const by = r.byYou ? "you" : fullName(r.ResolvedBy);
                            return (
                                <li key={r._id} className="rounded-md border bg-surface p-3 text-sm">
                                    <p className="font-medium">{r.status === "removed" ? "Removed" : "Dismissed"}{by && ` by ${by}`} <span className="font-normal text-muted">on {new Date(r.updatedAt).toLocaleDateString()}</span></p>
                                    <p>{r.type === "listing" ? "Listing" : "Message"}: {caseTitle({ type: r.type, target: r.target })}</p>
                                    <p className="text-muted">{r.reason}{r.details && `: "${r.details}"`}</p>
                                </li>
                            );
                        })}
                    </ul>
            )}

            {!unreachable && tab === "open" && (
                cases.length === 0
                    ? <p className="rounded-md border bg-surface p-4 text-muted">No reports to review. New reports from listings and chats show up here.</p>
                    : <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_1fr]">
                        <ul className={`flex min-w-0 flex-col gap-2 ${showDetail ? "hidden lg:flex" : ""}`}>
                            {cases.map((c) => (
                                <li key={c.key}>
                                    <button
                                        type="button"
                                        onClick={() => pick(c.key)}
                                        aria-current={c.key === selected.key}
                                        className={`w-full cursor-pointer rounded-md border bg-surface p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${c.key === selected.key ? "border-primary" : "hover:border-primary"}`}
                                    >
                                        <p className="truncate font-medium"><span className="text-muted">{c.type === "listing" ? "Listing" : "Message"}:</span> {caseTitle(c)}</p>
                                        <p className="text-sm text-muted">{plural(c.reports.length, "report")}, {timeAgo(c.reports[0].createdAt, now)}</p>
                                    </button>
                                </li>
                            ))}
                        </ul>

                        {/* a div, not a section: globals.css centers every <section> for the landing page */}
                        <div role="region" aria-label="Report details" className={`min-w-0 rounded-md border bg-surface p-4 ${showDetail ? "" : "hidden lg:block"}`}>
                            <button type="button" onClick={() => setShowDetail(false)} className={`${button.Light} mb-4 lg:hidden`}>Back to queue</button>

                            <h2 className="mb-3 text-lg font-bold">Reported {noun}</h2>
                            <Evidence type={selected.type} target={selected.target} />

                            <h3 className="mb-2 mt-6 font-medium">Why it was reported</h3>
                            <p className="text-sm">{plural(selected.reports.length, "report")}: {reasonSummary(selected.reports)}</p>
                            <ul className="mt-2 flex flex-col gap-1 text-sm text-muted">
                                {selected.reports.filter((r) => r.details).map((r) => (
                                    <li key={r._id}>{r.reason}: &quot;{r.details}&quot;</li>
                                ))}
                            </ul>
                            <p className="mt-2 text-sm text-muted">
                                Reported by {[...new Set(selected.reports.map((r) => fullName(r.Reporter)))].join(", ")}
                            </p>

                            <div className="mt-6 flex flex-wrap gap-2">
                                {/* nothing left to remove once the owner deleted it, so only Dismiss stays */}
                                {selected.target && <button type="button" disabled={busy} onClick={() => dialogRef.current.showModal()} className={button.Danger}>Remove {noun}</button>}
                                <button type="button" disabled={busy} onClick={() => act("dismiss")} className={button.Light}>Dismiss reports</button>
                            </div>
                        </div>
                    </div>
            )}

            {/* Escape or clicking the dark backdrop closes it */}
            <dialog
                ref={dialogRef}
                onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border bg-surface p-6 text-left text-sm text-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
            >
                <h2 className="text-lg font-bold">Remove this {noun}?</h2>
                <p className="mt-1 text-muted">It disappears for everyone and can&apos;t be restored.</p>
                <div className="mt-4 flex justify-end gap-2">
                    <button type="button" onClick={() => dialogRef.current.close()} className={button.Light}>Cancel</button>
                    <button type="button" onClick={confirmRemove} className={button.Danger}>Remove {noun}</button>
                </div>
            </dialog>
        </div>
    );
}
