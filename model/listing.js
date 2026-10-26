import "server-only";
import { apiFile, apiRequest } from "@/model/api";

// listing model => talks to the listing service, routes follow the team backend's service/listing/LISTING.md
// its own service and port; without LISTING_API_URL it tries the account service's API_URL, which answers 404
// and the views show "listings aren't available yet"
const LISTINGS = "/api/v1/listings";
const baseUrl = () => process.env.LISTING_API_URL || process.env.API_URL;
const request = (path, options) => apiRequest(path, { ...options, baseUrl: baseUrl() });

// every call needs the member's token, the service only shows listings at their school
export const Listing = {
    // the marketplace: active listings, newest first
    findAll(token) {
        return request(LISTINGS, { token });
    },

    // every listing a member published, sold and reserved ones included (their own: everything but deleted)
    // the service's largest page (default 24), My Listings splits and pages them itself
    findBySeller(sellerId, token) {
        return request(`${LISTINGS}?seller=${encodeURIComponent(sellerId)}&limit=100`, { token });
    },

    findById(id, token) {
        return request(`${LISTINGS}/${encodeURIComponent(id)}`, { token });
    },

    create(listing, token) {
        return request(LISTINGS, { method: "POST", body: listing, token });
    },

    update(id, listing, token) {
        return request(`${LISTINGS}/${encodeURIComponent(id)}`, { method: "PUT", body: listing, token });
    },

    // one photo (a File) => { success, image: { id, url } }; the url then goes in a listing's images
    uploadImage(file, token) {
        const body = new FormData();
        body.set("image", file);
        return request(`${LISTINGS}/images`, { method: "POST", body, token });
    },

    // the photo's bytes, as the backend's Response (only for students at the uploader's school)
    image(id, token) {
        return apiFile(`${LISTINGS}/images/${encodeURIComponent(id)}`, { token, baseUrl: baseUrl() });
    },

    remove(id, token) {
        return request(`${LISTINGS}/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
};
