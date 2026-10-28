'use client';
import { useState } from "react"
import { useRouter } from "next/navigation";

// POSTs to /api/listings, which passes it on to the listing service as the signed in user
export default function ListingForm(){
    const router = useRouter();
    const [price, setPrice] = useState("");
    const [title, setTitle] = useState("")
    const [descriptionText, setDescriptionText] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [quantity, setQuantity] = useState("1");



    function handlePrice(e){
        const input = e.target.value;
        const isNum = /^[0-9]*(\.[0-9]{0,2})?$/.test(input);
        if(isNum){
            setPrice(input);
        }
    }



    async function handleSubmit(e){
        e.preventDefault();
        const newErrors = {};
        //Resetting errors first and foremost

        if(!title){
            newErrors.title = "The title cannot be left blank";
        }
        if(!descriptionText){
            newErrors.descriptionText = "The description cannot be left blank";
        }
        // the listing service rejects a price of 0 for now, so free items can't be listed yet
        if(!price || Number(price) <= 0){
            newErrors.price = "The price must be more than 0.00";
        }
        if(!imageUrl){
            newErrors.imageUrl = "The image URL cannot be left blank";
        }

        if(Object.keys(newErrors).length > 0){
            const errorMessages = Object.values(newErrors);
            alert("Please correct the following:\n" + errorMessages.join('\n'));
            return;
        }

        // limits match common/model/listing.ts in the backend: title <= 100, description <= 500
        const res = await fetch("/api/listings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title,
                descriptionText,
                imageUrl,
                price: Number(price),
                quantity: Number(quantity) || undefined
            })
        });

        // services send errors as { error: "..." }
        if(!res.ok){
            const text = (await res.text()) || `Something went wrong (${res.status})`;
            let message = text;
            try { message = JSON.parse(text).error ?? text; } catch {}
            alert(message);
            return;
        }

        // Once the listing is created, the form is cleared
        setTitle("");
        setDescriptionText("");
        setPrice("");
        setImageUrl("");
        setQuantity("1");

        router.push("/my-listings");
        router.refresh(); // re-render server components so the new listing shows
    }
    return(
        <form onSubmit={handleSubmit}>
            <label htmlFor="Title">Title</label>
            <input type="text" id="Title" name="Title" maxLength={100} onChange={(e) => setTitle(e.target.value)} value={title}/>

            <label htmlFor="Description">Description</label>
            <textarea id="Description" name="Description" maxLength={500} value={descriptionText} onChange={(e)=>setDescriptionText(e.target.value)}/>

            <label htmlFor="Price">Price</label>
            <input type="text" id="Price" placeholder="0.00" onChange={handlePrice} value={price} required/>

            <label htmlFor="Quantity">Quantity</label>
            <input type="number" id="Quantity" min={1} onChange={(e) => setQuantity(e.target.value)} value={quantity}/>

            {/* the service stores one image url, there's no upload route yet */}
            <label htmlFor="ImageUrl">Image URL</label>
            <input type="url" id="ImageUrl" placeholder="https://" onChange={(e) => setImageUrl(e.target.value)} value={imageUrl} required/>

            <button  type="submit">Submit</button>
        </form>
    )


}
