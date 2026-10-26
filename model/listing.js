import "server-only";
import { apiFile, apiRequest } from "@/model/api";

const LISTINGS = "/api/v1/listings";
const baseUrl = () => process.env.LISTING_API_URL || process.env.API_URL;
const request = (path, options) => apiRequest(path, { ...options, baseUrl: baseUrl() });

export const Listing = {
    findAll(token) {
        return request(LISTINGS, { token });
    },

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

    uploadImage(file, token) {
        const body = new FormData();
        body.set("image", file);
        return request(`${LISTINGS}/images`, { method: "POST", body, token });
    },

    image(id, token) {
        return apiFile(`${LISTINGS}/images/${encodeURIComponent(id)}`, { token, baseUrl: baseUrl() });
    },

    remove(id, token) {
        return request(`${LISTINGS}/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
};
