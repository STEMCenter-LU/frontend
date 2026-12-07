'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";

function extractImageUrl(data) {
    return data?.imageUrl ?? data?.url ?? data?.link ?? data?.data?.imageUrl ?? data?.data?.url ?? data?.data?.link ?? "";
}

// POSTs image to /api/listings/upload first, then POSTs listing data to /api/listings
export default function ListingForm() {
    const router = useRouter();
    const [price, setPrice] = useState("");
    const [title, setTitle] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [descriptionText, setDescriptionText] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handlePrice(e) {
        const input = e.target.value;
        const isNum = /^[0-9]*(\.[0-9]{0,2})?$/.test(input);
        if (isNum) {
            setPrice(input);
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        const newErrors = {};

        if (!title.trim()) newErrors.title = "The title cannot be left blank";
        if (!descriptionText.trim()) newErrors.descriptionText = "The description cannot be left blank";
        if (!price) newErrors.price = "The price cannot be left blank";
        if (!imageFile) newErrors.image = "Please select an image file";

        if (Object.keys(newErrors).length > 0) {
            alert("Please correct the following:\n" + Object.values(newErrors).join('\n'));
            return;
        }

        setSubmitting(true);
        try {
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
            const imageUrl = extractImageUrl(uploadJson);
            if (!imageUrl) {
                throw new Error("Image uploaded, but no image link was returned");
            }

            const listingData = {
                title: title.trim(),
                descriptionText: descriptionText.trim(),
                price: parseFloat(price),
                imageUrl,
            };

            const response = await fetch("/api/listings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(listingData)
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || errData.error || "Failed to create listing");
            }

            alert("Listing created successfully!");
            router.refresh();
        } catch (error) {
            alert("Error: " + error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <label htmlFor="Title">Title</label>
            <input type="text" id="Title" name="Title" onChange={(e) => setTitle(e.target.value)} value={title} />

            <label htmlFor="DescriptionText">Description</label>
            <textarea id="DescriptionText" name="DescriptionText" onChange={(e) => setDescriptionText(e.target.value)} value={descriptionText} />

            <label htmlFor="Price">Price</label>
            <input type="text" id="Price" placeholder="0.00" onChange={handlePrice} value={price} required />

            <label htmlFor="ImageFile">Image</label>
            <input
                type="file"
                id="ImageFile"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                required
            />

            <button className="create-button" type="submit" disabled={submitting}>
                {submitting ? "Uploading..." : "Submit"}
            </button>
        </form>
    );
}