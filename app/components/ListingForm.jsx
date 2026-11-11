'use client';
import { useState } from "react"
import { useRouter } from "next/navigation";

// POSTs to /api/listings, which passes it on to the listing service as the signed in user
export default function ListingForm(){
    const router = useRouter();
    const [price, setPrice] = useState("");
    const [title, setTitle] = useState("")
    const [imageUrl, setImageUrl] = useState("");
    const [descriptionText, setDescriptionText] = useState("");

    function handlePrice(e){
        const input = e.target.value;
        const isNum = /^[0-9]*(\.[0-9]{0,2})?$/.test(input);
        if(isNum){
            setPrice(input);
        }
    }

   async function handleSubmit(e) {
    e.preventDefault();
    const newErrors = {};

    if (!title) newErrors.title = "The title cannot be left blank";
    if (!descriptionText) newErrors.descriptionText = "The description cannot be left blank";
    if (!price) newErrors.price = "The price cannot be left blank";
    if (!imageUrl) newErrors.imageUrl = "The image URL cannot be left blank";

    if (Object.keys(newErrors).length > 0) {
        console.log(imageUrl);
        alert("Please correct the following:\n" + Object.values(newErrors).join('\n'));
        return;
    }

    const listingData = {
        title,
        descriptionText,
        price: parseFloat(price),
        imageUrl,
    };

    try {
        const response = await fetch("/api/listings", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
    },
        body: JSON.stringify(listingData)
    });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.message || "Failed to create listing");
        }

        alert("Listing created successfully!");
        // Optionally redirect or reset form here
    } catch (error) {
        alert("Error: " + error.message);
    }
}
    return(
        <form onSubmit={handleSubmit}>
            <label htmlFor="Title">Title</label>
            <input type="text"  name="Title" onChange={(e) => setTitle(e.target.value)} value={title}/>

            <label htmlFor="DescriptionText">Description</label>
            <textarea name="DescriptionText" onChange={(e) => setDescriptionText(e.target.value)} value={descriptionText} />

            <label htmlFor="Price">Price</label>
            <input type="text" placeholder="0.00" onChange={handlePrice} value={price} required/>
            <label htmlFor="images" required>Images</label>
            <input text="text" required name="image" value={imageUrl} onChange={(e)=>setImageUrl(e.target.value)} placeholder="image url"/>
            <button className="create-button" type="submit">Submit</button>
        </form>
    )


}
