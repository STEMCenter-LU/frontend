import { editListing, getListing, listingFormOptions, removeListing, setListingStatus } from "@/controller/listing";
import ListingOwnerPanel from "./ListingOwnerPanel";
import ListingView from "./ListingView";

// one listing for the pop-up and the full page; params => the route's { id }, read here behind the caller's <Suspense>
export default async function ListingDetail({ params, titleId }) {
  const { id } = await params;
  const listing = await getListing(id);
  return (
    <ListingView
      listing={listing}
      titleId={titleId}
      owner={
        listing.isMine && (
          <ListingOwnerPanel
            listing={listing}
            options={listingFormOptions()}
            actions={{ edit: editListing, setStatus: setListingStatus, remove: removeListing }}
          />
        )
      }
    />
  );
}
