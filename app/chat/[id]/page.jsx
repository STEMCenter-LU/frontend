import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import ChatRoom from "@/app/components/ChatRoom";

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
            <ChatRoom
                chatId={id}
                initialMessages={initialMessages}
                token={token}
                userId={userId}
            />
        </div>
    );
}