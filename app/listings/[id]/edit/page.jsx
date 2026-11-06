
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getListing } from "../../util/functions";
import ListingForm from "@/app/components/ListingForm";
export default function EditListingPage({params}){
    return (
        <div>
          <Suspense fallback={<p>Loading listing…</p>}>
            <ListingDetails params={params} />
          </Suspense>
        </div>
      );
}

async function ListingDetails({ params }) {
  const token = (await cookies()).get("authToken")?.value;
  if (!token) redirect("/login");

  const { id } = await params;

  const listing = await getListing(id);
  if (!listing) return <p>Could not find this listing.</p>;

  return <ListingForm listing={listing} />;
}
