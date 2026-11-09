"use client"; // needs onClick, so this runs in the browser

import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

// takes the listing id so it can call DELETE /api/listings/:id
export default function DeleteListingButton({ id }) {
    const router = useRouter();

    async function handleDelete() {
        if (!confirm("Are you sure you want to delete this listing?")) return;

        const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });

        if (!res.ok) {
            alert("Failed to delete listing");
            return;
        }
        
        alert("Listing deleted successfully")
        // back to the user's listings, refresh so the deleted one is gone straight away
        router.push("/my-listings");
        router.refresh();
    }

    return <button type="button" onClick={handleDelete} className={button.Dark}>Delete</button>;
}
