import { getListingImage } from "@/controller/listing";

// a listing photo, fetched from the listing service with the member's session (only students at the same school see it)
export async function GET(request, { params }) {
  return getListingImage((await params).id);
}
