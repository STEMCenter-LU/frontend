import { getListingImage } from "@/controller/listing";

export async function GET(request, { params }) {
  return getListingImage((await params).id);
}
