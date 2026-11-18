// /createListing => form for posting a new listing
import ListingForm from "../components/ListingForm";

export default function CreateListingPage() {
  return (
    <div className="create-listing-page">
      <h1>Create Listing</h1>
      <div className="create-listing-container">
        <ListingForm />
      </div>
    </div>
  );
}
