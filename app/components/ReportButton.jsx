"use client"; // needs state and the dialog element, so this runs in the browser

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

// what can go wrong with each kind of content
const REASONS = {
    message: ["Harassment or bullying", "Spam or scam", "Offensive or inappropriate", "Other"],
    listing: ["Prohibited or unsafe item", "Scam or misleading", "Offensive or inappropriate image", "Other"],
    review: ["We never traded", "False or misleading", "Harassment or offensive", "Other"],
};

// Report opens a dialog: pick a reason (explain it if "Other"), then submit. type is "message", "listing" or "review"
export default function ReportButton({ type, targetId, label = "Report", className = button.Light }) {
    const router = useRouter();
    const dialogRef = useRef(null);
    const [reason, setReason] = useState("");
    const [details, setDetails] = useState("");
    const [status, setStatus] = useState(""); // "", "sending", "sent" or an error message

    // "Other" means nothing unless the user says what's wrong
    const canSend = reason && (reason !== "Other" || details.trim()) && status !== "sending";

    function open() {
        setReason("");
        setDetails("");
        setStatus("");
        dialogRef.current.showModal();
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setStatus("sending");

        const res = await fetch("/api/report", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type, targetId, reason, details: reason === "Other" ? details.trim() : "" }),
        });

        // signed out => log in first
        if (res.status === 401) {
            router.push("/login");
            return;
        }

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setStatus(data.error || "Couldn't send the report. Please try again.");
            return;
        }

        setStatus("sent");
        setTimeout(() => dialogRef.current?.close(), 1500);
    }

    return (
        <>
            <button type="button" onClick={open} className={className}>{label}</button>

            {/* Escape or clicking the dark backdrop closes it */}
            <dialog
                ref={dialogRef}
                onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border bg-surface p-6 text-left text-sm text-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
            >
                {status === "sent" ? (
                    <div className="flex flex-col items-center gap-2 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-2xl text-accent">✓</span>
                        <h2 className="text-lg font-bold">Report sent</h2>
                        <p className="text-muted">Thanks. A moderator will review this {type}.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div>
                            <h2 className="text-lg font-bold">Report this {type}</h2>
                            <p className="text-muted">Moderators will review it. The other person won&apos;t know who reported it.</p>
                        </div>

                        <fieldset className="flex flex-col gap-2">
                            <legend className="mb-2 font-medium">Why are you reporting it?</legend>
                            {REASONS[type].map((r) => (
                                <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 hover:bg-background ${reason === r ? "border-primary bg-background" : ""}`}>
                                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-primary" />
                                    {r}
                                </label>
                            ))}
                        </fieldset>

                        {/* only "Other" needs an explanation, the listed reasons speak for themselves */}
                        {reason === "Other" && <label className="flex flex-col gap-1">
                            <span className="font-medium">What&apos;s wrong?</span>
                            <textarea
                                autoFocus
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                rows={3}
                                maxLength={500}
                                placeholder="Tell the moderators what's wrong"
                                className="resize-none rounded-md border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </label>}

                        {status && status !== "sending" && <p className="text-danger">{status}</p>}

                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => dialogRef.current.close()} className={button.Light}>Cancel</button>
                            <button type="submit" disabled={!canSend} className={button.Danger}>
                                {status === "sending" ? "Sending..." : "Submit report"}
                            </button>
                        </div>
                    </form>
                )}
            </dialog>
        </>
    );
}
