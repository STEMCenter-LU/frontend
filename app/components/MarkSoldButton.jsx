"use client"; // needs state and the dialog element, so this runs in the browser

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

// Mark as sold opens a dialog: pick who bought it from the people who messaged you, then confirm
// buyers is [{ _id, firstName, lastName }]. the buyer and seller can rate each other once it's sold
export default function MarkSoldButton({ listingId, buyers }) {
    const router = useRouter();
    const dialogRef = useRef(null);
    const [buyer, setBuyer] = useState("");
    const [status, setStatus] = useState(""); // "", "sending" or an error message

    function open() {
        setBuyer("");
        setStatus("");
        dialogRef.current.showModal();
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setStatus("sending");

        const res = await fetch(`/api/listings/${listingId}/sold`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ buyer }),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setStatus(data.error || "Couldn't mark it as sold. Please try again.");
            return;
        }

        dialogRef.current.close();
        router.refresh(); // the page reloads as sold
    }

    return (
        <>
            <button type="button" onClick={open} className={button.Dark}>Mark as sold</button>

            <dialog
                ref={dialogRef}
                onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border bg-surface p-6 text-left text-sm text-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
            >
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <h2 className="text-lg font-bold">Who bought it?</h2>
                        <p className="text-muted">It comes off the marketplace, and you and the buyer can rate each other.</p>
                    </div>

                    {buyers.length === 0 ? (
                        <p className="rounded-md border px-3 py-2 text-muted">
                            Nobody has messaged you about this yet. Once a buyer reaches out, you can mark it sold to them.
                        </p>
                    ) : (
                        <fieldset className="flex flex-col gap-2">
                            <legend className="mb-2 font-medium">People who messaged you</legend>
                            {buyers.map((b) => (
                                <label key={b._id} className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 hover:bg-background ${buyer === b._id ? "border-primary bg-background" : ""}`}>
                                    <input type="radio" name="buyer" value={b._id} checked={buyer === b._id} onChange={() => setBuyer(b._id)} className="accent-primary" />
                                    {b.firstName} {b.lastName}
                                </label>
                            ))}
                        </fieldset>
                    )}

                    {status && status !== "sending" && <p className="text-danger">{status}</p>}

                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => dialogRef.current.close()} className={button.Light}>Cancel</button>
                        <button type="submit" disabled={!buyer || status === "sending"} className={button.Dark}>
                            {status === "sending" ? "Saving..." : "Mark as sold"}
                        </button>
                    </div>
                </form>
            </dialog>
        </>
    );
}
