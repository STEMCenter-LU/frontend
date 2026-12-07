"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

function extractImageUrl(data) {
    return data?.imageUrl ?? data?.url ?? data?.link ?? data?.data?.imageUrl ?? data?.data?.url ?? data?.data?.link ?? "";
}

// PUTs to /api/listings/:id, uploading a new image file first if one was selected
export default function EditListingForm({ listing }) {
    const router = useRouter();

    const [title, setTitle] = useState(listing.title || "");
    const [descriptionText, setDescriptionText] = useState(listing.descriptionText || "");
    const [price, setPrice] = useState(listing.price?.toString() || "");
    const [imageUrl, setImageUrl] = useState(listing.imageUrl || "");
    const [imageFile, setImageFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const [errors, setErrors] = useState({});

    function handlePrice(e) {
        const input = e.target.value;
        if (/^[0-9]*(\.[0-9]{0,2})?$/.test(input)) setPrice(input);
    }

    function validate() {
        const newErrors = {};

        if (!title.trim()) newErrors.title = "The title cannot be left blank";
        if (!descriptionText.trim()) newErrors.descriptionText = "The description cannot be left blank";
        if (!price) newErrors.price = "The price cannot be left blank";
        if (!imageFile && !imageUrl.trim()) newErrors.image = "An image is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        try {
            let finalImageUrl = imageUrl.trim();

            if (imageFile) {
                const uploadData = new FormData();
                uploadData.append("image", imageFile);

                const uploadRes = await fetch("/api/listings/upload", {
                    method: "POST",
                    body: uploadData
                });

                if (!uploadRes.ok) {
                    const errText = await uploadRes.text();
                    throw new Error(errText || "Failed to upload image");
                }

                const uploadJson = await uploadRes.json();
                finalImageUrl = extractImageUrl(uploadJson);
                if (!finalImageUrl) {
                    throw new Error("Image uploaded, but no image link was returned");
                }
                setImageUrl(finalImageUrl);
            }

            const res = await fetch(`/api/listings/${listing._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: title.trim(),
                    descriptionText: descriptionText.trim(),
                    imageUrl: finalImageUrl,
                    price: parseFloat(price)
                })
            });

            if (!res.ok) {
                alert("Failed to update listing");
                return;
            }

            router.push(`/listings/${listing._id}`);
            router.refresh();
        } catch (error) {
            alert("Error: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md p-4">
            <div className="flex flex-col gap-1">
                <label htmlFor="Title">Title</label>
                <input id="Title" className="border rounded p-2" type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
                {errors.title && <p className="text-danger">{errors.title}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="DescriptionText">Description</label>
                <textarea id="DescriptionText" className="border rounded p-2" value={descriptionText} onChange={(e) => setDescriptionText(e.target.value)} maxLength={500} />
                {errors.descriptionText && <p className="text-danger">{errors.descriptionText}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="Price">Price</label>
                <input id="Price" className="border rounded p-2" type="text" placeholder="0.00" value={price} onChange={handlePrice} />
                {errors.price && <p className="text-danger">{errors.price}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="ImageFile">Replace Image (optional)</label>
                {imageUrl && (
                    <p className="text-sm break-all">Current image: {imageUrl}</p>
                )}
                <input
                    id="ImageFile"
                    className="border rounded p-2"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
                {errors.image && <p className="text-danger">{errors.image}</p>}
            </div>

            <button className={button.Dark} type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save"}
            </button>
        </form>
    );
}