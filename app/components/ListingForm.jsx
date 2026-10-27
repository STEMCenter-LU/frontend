'use client';
import { useState } from "react"
export default function ListingForm(){
    const [price, setPrice] = useState("");
    function handlePrice(e){
        const input = e.target.value;
        const isNum = /^[0-9]*(\.[0-9]{0,2})?$/.test(input);
        if(isNum){
            setPrice(input);
        }

    }
    return(
        <form>
            <label htmlFor="Title">Title</label>
            <input type="text"  name="Title"/>
            <label htmlFor="Category"></label>
            <label htmlFor="Course-ID">Course ID</label>
            <input type="text" name="Course-ID"/>
            <label htmlFor="Price">Price</label>
            <input type="text" placeholder="0.00" onChange={handlePrice} value={price}/>
            <label htmlFor="images">Images</label>
            <input type="image"/>
        </form>
    )

    
}