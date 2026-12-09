import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import ChatRoom from "@/app/components/ChatRoom";
import { getListing } from "@/app/util/functions";
import { button } from "@/app/util/styles";

function getUserIdFromToken(token) {
    try {
        const payloadPart = token.split(".")[1];
        if (!payloadPart) return null;
        const decoded = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
        return decoded.userId || decoded.id || decoded.sub || null;
    } catch {
        return null;
    }
}

export default function ChatPage({ params }) {
    return (
        <Suspense fallback={<p>Loading chat...</p>}>
            <ChatContent params={params} />
        </Suspense>
    );
}

async function ChatContent({ params }) {
    await connection();
    const { id } = await params;
    const token = (await cookies()).get("authToken")?.value;

    if (!token) redirect("/login");

    const userId = getUserIdFromToken(token);

    const baseUrl = (
        process.env.ACCOUNT_SERVICE_URL || "https://lamp.vops.cc"
    ).replace(/\/+$/, "");

    const res = await fetch(
        `${baseUrl}/api/v1/groupchat/${id}/messages`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
        }
    );

    if (!res.ok) {
        return (
            <p className="p-4">
                Couldn&apos;t load this chat. It may not exist or you may not have access.
            </p>
        );
    }

    const initialMessages = await res.json();

    return (
        <div className="max-w-2xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Chat</h1>
            <SoldBanner chatId={id} userId={userId} token={token} baseUrl={baseUrl} />
            <ChatRoom
                chatId={id}
                initialMessages={initialMessages}
                token={token}
                userId={userId}
            />
        </div>
    );
}

// once the listing this chat is about is sold, the buyer and seller get a nudge to rate each other here
async function SoldBanner({ chatId, userId, token, baseUrl }) {
    const chatRes = await fetch(`${baseUrl}/api/v1/groupchat/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
    }).catch(() => null);
    if (!chatRes?.ok) return null;

    const chat = await chatRes.json();
    const listing = await getListing(chat.listing);
    if (listing?.status !== "sold") return null;

    const sellerId = listing.Owner?._id;
    const inSale = userId === sellerId || userId === listing.buyer;
    const otherId = userId === sellerId ? listing.buyer : sellerId;

    return (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface p-3">
            <span className="rounded-full bg-accent px-3 py-1 text-sm font-medium">Sold</span>
            <p className="flex-1">
                {inSale ? `"${listing.title}" was sold in this chat.` : `"${listing.title}" was sold to someone else.`}
            </p>
            {inSale && <Link href={`/seller/${otherId}`} className={button.Dark}>Leave a rating</Link>}
        </div>
    );
}
