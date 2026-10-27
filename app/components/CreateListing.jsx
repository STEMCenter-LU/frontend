import Link from "next/link";

// links to the create listing page. a Link (not redirect) so it only navigates when clicked
export default function CreateListing() {
    return (
        <div>
            <Link href="/createListing" className="btn btn-primary btn-block">Create Listing</Link>
        </div>
    )
}
