"use client"; // uses useState and handles form events, so this runs in the browser

import { useState } from "react";
import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

// edit form is pre-filled, so it takes the current listing as a prop
// PUTs to /api/listings/:id, which passes it on to the listing service as the signed in user
export default function EditListingForm({ listing }) {
    const router = useRouter();

    // state vars, populated from the listing prop
    const [title, setTitle] = useState(listing.title || "");
    const [descriptionText, setDescriptionText] = useState(listing.descriptionText || "");
    const [price, setPrice] = useState(listing.price?.toString() || "");
    const [imageUrl, setImageUrl] = useState(listing.imageUrl || "");

    // key/val dictionary of validation errors in the form
    const [errors, setErrors] = useState({});

    // only allow numbers with up to 2 decimals, same as the create form
    function handlePrice(e) {
        const input = e.target.value;
        if (/^[0-9]*(\.[0-9]{0,2})?$/.test(input)) setPrice(input);
    }

    // form validation, true when there are no errors
    function validate() {
        const newErrors = {};

        if (!title.trim()) newErrors.title = "The title cannot be left blank";
        if (!descriptionText.trim()) newErrors.descriptionText = "The description cannot be left blank";
        if (!price) newErrors.price = "The price cannot be left blank";
        if (!imageUrl.trim()) newErrors.imageUrl = "The image URL cannot be left blank";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        const res = await fetch(`/api/listings/${listing._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title, descriptionText, imageUrl,
                price: parseFloat(price)
            })
        });

        if (!res.ok) {
            alert("Failed to update listing");
            return;
        }

        // back to the listing, refresh so the server components show the new details
        router.push(`/listings/${listing._id}`);
        router.refresh();
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md p-4">
            <div className="flex flex-col gap-1">
                <label htmlFor="Title">Title</label>
                <input id="Title" className="border rounded p-2" type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
                {errors.title && <p className="text-red-600">{errors.title}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="DescriptionText">Description</label>
                <textarea id="DescriptionText" className="border rounded p-2" value={descriptionText} onChange={(e) => setDescriptionText(e.target.value)} maxLength={500} />
                {errors.descriptionText && <p className="text-red-600">{errors.descriptionText}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="Price">Price</label>
                <input id="Price" className="border rounded p-2" type="text" placeholder="0.00" value={price} onChange={handlePrice} />
                {errors.price && <p className="text-red-600">{errors.price}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="ImageUrl">Image URL</label>
                <input id="ImageUrl" className="border rounded p-2" type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                {errors.imageUrl && <p className="text-red-600">{errors.imageUrl}</p>}
            </div>

            <button className={button.Dark} type="submit">Save</button>
        </form>
    );
}
