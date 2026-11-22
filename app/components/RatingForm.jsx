import { useState } from "react"

export default function RatingForm(){
    const [selectedNum, setSelectedNum] = useState();
    function handleSubmit(e){
        e.preventDefault()

    }
    return(
        <form onSubmit={handleSubmit}>
           <fieldset>
             {[1, 2, 3, 4, 5].map((num) => (
          <label key={num}>
            <input type="radio" name="rating" value={num} />
            {num}
          </label>
        ))}
           </fieldset>
        </form>
    )
}