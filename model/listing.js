import "server-only";
import { apiRequest } from "@/model/api";

// listing model => talks to the backend's /listings endpoints
export const Listing = {
    findAll() {
        return apiRequest("/listings");
    },

    findById(id) {
        return apiRequest(`/listings/${encodeURIComponent(id)}`);
    },

    create(listing, token) {
        return apiRequest("/listings", { method: "POST", body: listing, token });
    },

    update(id, listing, token) {
        return apiRequest(`/listings/${encodeURIComponent(id)}`, { method: "PUT", body: listing, token });
    },

    remove(id, token) {
        return apiRequest(`/listings/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
};
