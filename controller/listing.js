import "server-only";
import { refresh } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { Listing } from "@/model/listing";
import { Program } from "@/model/program";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";
import { requireUser } from "@/controller/session";

export async function getListings() {
    const user = await requireUser();
    const listings = await listingsOrNull(Listing.findAll(await Session.getToken()));
    return listings?.filter((listing) => sellerId(listing) !== user.id).map(forView) ?? null;
}

const CURRENT_PER_PAGE = 11;

export async function getMyListings(page = 1) {
    const user = await requireUser();
    const listings = await listingsOrNull(Listing.findBySeller(user.id, await Session.getToken()));
    if (!listings) return null;

    const mine = listings
        .filter((listing) => listing.status !== "deleted")
        .sort((a, b) => changedAt(b) - changedAt(a))
        .map((listing) => ({ ...forView(listing), ...forSeller(listing) }));
    const current = mine.filter((listing) => listing.status !== "sold");

    const pageCount = Math.max(1, Math.ceil(current.length / CURRENT_PER_PAGE));
    const at = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pageCount);
    return {
        current: current.slice((at - 1) * CURRENT_PER_PAGE, at * CURRENT_PER_PAGE),
        sold: mine.filter((listing) => listing.status === "sold"),
        page: at,
        pageCount,
    };
}

const LISTING_CATEGORIES = ["textbook", "notes", "lab-equipment", "calculator", "electronics", "supplies", "other"];
const LISTING_CONDITIONS = ["new", "like-new", "good", "fair", "poor"];
const LISTING_LIMITS = { titleMin: 3, titleMax: 100, descriptionMax: 2000, priceMax: 10_000 };
const SELLER_STATUSES = ["active", "reserved", "sold"];
const STATUS_LABELS = { active: "Available", reserved: "Pending transaction", sold: "Sold", removed: "Removed by a moderator" };

export function listingFormOptions() {
    return {
        categories: LISTING_CATEGORIES.map((value) => ({ value, label: label(value) })),
        conditions: LISTING_CONDITIONS.map((value) => ({ value, label: label(value) })),
        limits: LISTING_LIMITS,
    };
}

export async function getListing(id, now) {
    const user = await requireUser(`/listings/${encodeURIComponent(id)}`);
    let listing;
    try {
        ({ listing } = await Listing.findById(id, await Session.getToken()));
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }

    now ??= new Date();
    const isMine = sellerId(listing) === user.id;
    return {
        ...forView(listing),
        images: (listing.images ?? []).map(imageForView),
        description: listing.description ?? null,
        isbn: listing.isbn ?? null,
        seller: sellerForView(listing),
        listedAt: formatDate(listing.createdAt),
        listedAgo: timeAgo(listing.createdAt, now),
        isMine,
        ...(isMine ? forSeller(listing) : { editable: false, removalReason: null, form: null }),
    };
}

export async function getListingImage(id) {
    const token = await Session.getToken();
    if (!token) return new Response("Sign in to see this photo.", { status: 401 });
    try {
        const res = await Listing.image(id, token);
        return new Response(res.body, {
            headers: {
                "Content-Type": res.headers.get("Content-Type") ?? "application/octet-stream",
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, max-age=31536000, immutable",
            },
        });
    } catch (err) {
        if (err instanceof ApiError) return new Response(err.message, { status: err.status });
        throw err;
    }
}

export async function createListing(prevState, formData) {
    "use server";

    const values = formValues(formData);
    const { errors, listing } = checkListing(values);
    if (Object.keys(errors).length) {
        return { status: "error", message: "Fix the highlighted fields.", errors, values };
    }

    const photos = readPhotos(formData);
    if (photos.error) return { status: "error", message: photos.error, errors: { photos: photos.error }, values };

    await requireUser();
    try {
        const token = await Session.getToken();
        const images = await uploadPhotos(photos, token);
        await Listing.create({ ...listing, ...(images.length && { images }) }, token);
    } catch (err) {
        return failure(err, values, "Listings aren't available yet. Check back soon.");
    }

    refresh();
    return { status: "created", message: `“${listing.title}” is listed.`, values: {} };
}

export async function editListing(prevState, formData) {
    "use server";

    const id = String(formData.get("id") ?? "");
    const values = formValues(formData);
    const { errors, listing } = checkListing(values);
    if (Object.keys(errors).length) {
        return { status: "error", message: "Fix the highlighted fields.", errors, values };
    }
    const photos = readPhotos(formData);
    if (photos.error) return { status: "error", message: photos.error, errors: { photos: photos.error }, values };

    await requireUser();
    try {
        const token = await Session.getToken();
        const images = await uploadPhotos(photos, token);
        await Listing.update(id, { description: "", isbn: "", ...listing, images }, token);
    } catch (err) {
        return failure(err, values);
    }

    refresh();
    return { status: "saved", message: "Changes saved.", values };
}

export async function setListingStatus(prevState, formData) {
    "use server";

    const id = String(formData.get("id") ?? "");
    const status = String(formData.get("status") ?? "");
    if (!SELLER_STATUSES.includes(status)) return { status: "error", message: "Choose a status." };

    await requireUser();
    try {
        await Listing.update(id, { status }, await Session.getToken());
    } catch (err) {
        return failure(err);
    }

    refresh();
    return { status: "saved", message: `Marked as ${STATUS_LABELS[status].toLowerCase()}.` };
}

export async function removeListing(prevState, formData) {
    "use server";

    await requireUser();
    try {
        await Listing.remove(String(formData.get("id") ?? ""), await Session.getToken());
    } catch (err) {
        return failure(err);
    }

    redirect("/my-listings");
}

const PHOTOS_MAX = 8;
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export function readPhotos(formData) {
    const keep = formData.getAll("keepImages").map(String).filter(Boolean);
    const files = formData.getAll("photos").filter((file) => typeof file === "object" && file.size > 0);
    if (keep.length + files.length > PHOTOS_MAX) return { error: `Add up to ${PHOTOS_MAX} photos.` };
    if (files.some((file) => !file.type.startsWith("image/"))) return { error: "Photos need to be images (JPEG, PNG, WebP or GIF)." };
    if (files.some((file) => file.size > PHOTO_MAX_BYTES)) return { error: "Each photo can be up to 5 MB." };
    return { keep, files };
}

async function uploadPhotos({ keep, files }, token) {
    const uploaded = [];
    for (const file of files) {
        const { image } = await Listing.uploadImage(file, token);
        uploaded.push(image.url);
    }
    return [...keep, ...uploaded].map((url) => ({ url }));
}

function formValues(formData) {
    return {
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        category: String(formData.get("category") ?? ""),
        condition: String(formData.get("condition") ?? ""),
        price: String(formData.get("price") ?? "").trim(),
        isbn: String(formData.get("isbn") ?? "").trim(),
    };
}

function failure(err, values = {}, notFoundMessage = "This listing no longer exists.") {
    if (err instanceof ApiError && err.status === 404) {
        return { status: "error", message: notFoundMessage, values };
    }
    if (err instanceof ApiError) {
        return { status: "error", message: err.message, errors: err.errors, values };
    }
    console.error(err);
    return { status: "error", message: "Can't reach STEM Center right now. Try again in a moment.", values };
}

export function checkListing(values) {
    const errors = {};
    const { titleMin, titleMax, descriptionMax, priceMax } = LISTING_LIMITS;

    if (values.title.length < titleMin) errors.title = `Give it a title of at least ${titleMin} characters.`;
    else if (values.title.length > titleMax) errors.title = `Keep the title to ${titleMax} characters.`;

    if (values.description.length > descriptionMax) {
        errors.description = `Keep the description to ${descriptionMax} characters.`;
    }

    if (!LISTING_CATEGORIES.includes(values.category)) errors.category = "Choose a category.";
    if (!LISTING_CONDITIONS.includes(values.condition)) errors.condition = "Choose a condition.";

    const priceCents = parsePrice(values.price);
    if (values.price === "") errors.price = "Enter a price, or 0 to give it away.";
    else if (priceCents === null) errors.price = "Enter a price like 45 or 45.50.";
    else if (priceCents > priceMax * 100) errors.price = `The most you can ask is $${priceMax.toLocaleString("en-CA")}.`;

    const isbn = values.isbn.replace(/[\s-]/g, "").toUpperCase();
    if (isbn && !validIsbn(isbn)) errors.isbn = "That isn't a valid ISBN-10 or ISBN-13.";

    const listing = {
        title: values.title,
        category: values.category,
        condition: values.condition,
        priceCents,
        ...(values.description && { description: values.description }),
        ...(isbn && { isbn }),
    };
    return { errors, listing };
}

function parsePrice(value) {
    const match = /^\$?\s*(\d{1,6})(?:\.(\d{1,2}))?$/.exec(value.replaceAll(",", ""));
    if (!match) return null;
    return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

function validIsbn(isbn) {
    if (/^\d{9}[\dX]$/.test(isbn)) {
        const sum = [...isbn].reduce((total, c, i) => total + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
        return sum % 11 === 0;
    }
    if (/^\d{13}$/.test(isbn)) {
        const sum = [...isbn].reduce((total, c, i) => total + Number(c) * (i % 2 ? 3 : 1), 0);
        return sum % 10 === 0;
    }
    return false;
}

async function listingsOrNull(request) {
    try {
        const data = await request;
        return Array.isArray(data) ? data : (data?.listings ?? []);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
    }
}

function forView(listing) {
    const [first] = listing.images ?? [];
    return {
        id: listing._id,
        image: first ? imageForView(first) : null,
        title: listing.title,
        price: formatPrice(listing.priceCents),
        category: label(listing.category),
        condition: label(listing.condition),
        status: listing.status ?? "active",
        statusLabel: STATUS_LABELS[listing.status ?? "active"] ?? label(listing.status),
    };
}

function forSeller(listing) {
    return {
        editable: listing.status === "active" || listing.status === "reserved",
        removalReason: listing.removalReason ?? null,
        form: {
            title: listing.title,
            description: listing.description ?? "",
            category: listing.category,
            condition: listing.condition,
            price: priceInput(listing.priceCents),
            isbn: listing.isbn ?? "",
            images: (listing.images ?? []).map((image) => ({ url: image.url, ...imageForView(image) })),
        },
    };
}

function imageForView(image) {
    const uploaded = /^\/api\/v1\/listings\/images\/([a-f0-9]{24})$/.exec(image.url ?? "");
    return { src: uploaded ? `/listing-images/${uploaded[1]}` : image.url, alt: image.alt ?? "" };
}

function sellerId(listing) {
    return String(listing.seller?._id ?? listing.seller ?? "");
}

function sellerForView(listing) {
    const seller = listing.seller ?? {};
    const name = [seller.firstName, seller.lastName].filter(Boolean).join(" ") || null;
    const rating = seller.rating?.count ? { average: Math.round(seller.rating.average * 10) / 10, count: seller.rating.count } : null;
    const message = seller.email
        ? `mailto:${seller.email}?${new URLSearchParams({
              subject: `About your STEM Center listing: ${listing.title}`,
              body: `Hi ${seller.firstName ?? ""}, is "${listing.title}" still available?`,
          })
              .toString()
              .replaceAll("+", "%20")}`
        : null;
    return {
        name,
        initials: [seller.firstName?.[0], seller.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "?",
        program: seller.program ? (Program.findById(seller.program)?.label ?? null) : null,
        rating,
        email: seller.email ?? null,
        message,
    };
}

function timeAgo(value, now) {
    const then = Date.parse(value);
    if (Number.isNaN(then)) return null;
    const seconds = Math.max(0, (now.getTime() - then) / 1000);
    if (seconds < 60) return "just now";
    const units = [
        ["year", 365 * 86400],
        ["month", 30 * 86400],
        ["week", 7 * 86400],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
    ];
    const [unit, size] = units.find(([, size]) => seconds >= size);
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(seconds / size), unit);
}

function changedAt(listing) {
    return Date.parse(listing.updatedAt ?? listing.createdAt) || 0;
}

function formatPrice(cents) {
    if (!cents) return "Free";
    return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
}

function priceInput(cents) {
    return cents ? (cents / 100).toFixed(2) : "0";
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" }).format(date);
}

function label(value) {
    if (!value) return null;
    const words = value.replaceAll("-", " ");
    return words[0].toUpperCase() + words.slice(1);
}
