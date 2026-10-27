'use client';
import { useState } from "react"
export default function ListingForm(){
    const [price, setPrice] = useState("");
    const [title, setTitle] = useState("")
    const [courseId, setCourseId] = useState("");
    const [category, setCategory] = useState("");
    


    function handlePrice(e){
        const input = e.target.value;
        const isNum = /^[0-9]*(\.[0-9]{0,2})?$/.test(input);
        if(isNum){
            setPrice(input);
        }
    }

    

    function handleSubmit(e){
        e.preventDefault();
        const newErrors = {};
        //Resetting errors first and foremost

        if(!courseId){
            newErrors.courseId = "The course ID cannot be left blank";
        }
        if(!price){
            newErrors.price = "The Price cannot be left blank, if its free put 0.00";
        }
        if(!title){
            newErrors.title = "The title cannot be left blank";
        }
        if(!category){
            newErrors.category = "The cannot leave category blank"
        }

        if(Object.keys(newErrors).length > 0){
            const errorMessages = Object.values(newErrors);
            alert("Please correct the following:\n" + errorMessages.join('\n'));
        }

    }
    return(
        <form onSubmit={handleSubmit}>
            <label htmlFor="Title">Title</label>
            <input type="text"  name="Title" onChange={(e) => setTitle(e.target.value)} value={title}/>

            <label htmlFor="Category">Category</label>
            <input type="text" name="Category" value={category} onChange={(e)=>setCategory(e.target.value)}/>

            <label htmlFor="Course-ID">Course ID</label>
            <input type="text" name="Course-ID"onChange={(e) => setCourseId(e.target.value)} value={courseId}/>

            <label htmlFor="Price">Price</label>
            <input type="text" placeholder="0.00" onChange={handlePrice} value={price} required/>
            <label htmlFor="images" required>Images</label>
            <input type="image" required/>
            <button  type="submit">Submit</button>
        </form>
    )

    
}