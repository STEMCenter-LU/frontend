import { useRouter } from "next/router";
export default function DeleteListingButton({id}){
    const router = useRouter();
    const handleDelete = async() =>{
        if(!confirm('Are you sure you want to delete this Listing?')){
            return;
        }else{
            try{
                const respnse = await fetch(`/api/listings/${id}`,{
                    method: 'DELETE'
                });
                if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Failed to delete listing");
        }
        alert("Listing deleted successfully!");
        router.push("/my-listings");
        router.refresh();
                

            }catch{
                alert("Error: " + error.message);
            }
        }
    }

    return(
        <button onSubmit={handleDelete}>Delete Listing</button>
    )
}


 

        
        