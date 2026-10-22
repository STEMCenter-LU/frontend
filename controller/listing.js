import "server-only";
import { notFound } from "next/navigation";
import { Listing } from "@/model/listing";
import { ApiError } from "@/model/api";

export async function getListings() {
    return Listing.findAll();
}

export async function getListing(id) {
    try {
        return await Listing.findById(id);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
}

export async function createListing(listing, token) {
    return Listing.create(listing, token);
}

export async function updateListing(id, listing, token) {
    return Listing.update(id, listing, token);
}

export async function deleteListing(id, token) {
    return Listing.remove(id, token);
}
