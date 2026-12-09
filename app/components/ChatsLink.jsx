"use client"; // checks for new messages in the browser, so this runs on the client

import { useEffect, useRef, useState, Suspense } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { button } from "@/app/util/styles";

const CHECK_EVERY = 10000; // 10s, inside the 15s the requirements allow (NFR-02)

// 1. Inner component that holds all the logic and uses usePathname
function ChatsLinkInner() {
    const pathname = usePathname();
    const [total, setTotal] = useState(0);
    const [toast, setToast] = useState(null); // the chat that just got a new message
    const lastCounts = useRef(null); // chat id => unread count at the last check, null before the first one

    useEffect(() => {
        let stopped = false;

        async function check() {
            if (stopped || document.hidden) return; // no point checking a tab nobody is looking at

            const res = await fetch("/api/groupchat/unread", { cache: "no-store" }).catch(() => null);
            if (stopped || !res) return;

            // signed out => nothing to check until they log in
            if (res.status === 401) {
                stopped = true;
                return;
            }
            if (!res.ok) return;

            const data = await res.json();
            setTotal(data.total);

            // a chat with more unread messages than last time just got a new one (skip it if it's already open)
            if (lastCounts.current) {
                const fresh = data.chats.find((c) => c.unreadCount > (lastCounts.current[c._id] || 0));
                if (fresh && pathname !== `/chat/${fresh._id}`) setToast(fresh);
            }
            lastCounts.current = Object.fromEntries(data.chats.map((c) => [c._id, c.unreadCount]));
        }

        check();
        const timer = setInterval(check, CHECK_EVERY);
        document.addEventListener("visibilitychange", check); // check straight away when they come back to the tab
        window.addEventListener("chat-read", check); // ChatRoom fires this after marking a chat read

        return () => {
            stopped = true;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", check);
            window.removeEventListener("chat-read", check);
        };
    }, [pathname]);

    // the pop-up goes away by itself after a few seconds
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 6000);
        return () => clearTimeout(timer);
    }, [toast]);

    return (
        <>
            <Link
                href="/chat"
                className={`${button.Light} relative`}
                aria-label={total > 0 ? `Chats, ${total} unread` : "Chats"}
            >
                Chats
                {total > 0 && (
                    <span aria-hidden="true" className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-on-primary ring-2 ring-surface">
                        {total > 9 ? "9+" : total}
                    </span>
                )}
            </Link>

            {/* rendered into <body>, since the navbar's backdrop-blur would pin a fixed pop-up inside the navbar */}
            {toast && typeof document !== 'undefined' && createPortal(
                <div role="status" className="toast-in fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 rounded-lg border bg-surface p-4 text-sm text-foreground shadow-xl">
                    <div>
                        <p className="font-bold">New message</p>
                        <p className="truncate text-muted">{toast.title || "Conversation"}</p>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setToast(null)} className={button.Light}>Dismiss</button>
                        <Link href={`/chat/${toast._id}`} onClick={() => setToast(null)} className={button.Dark}>Open chat</Link>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}

// 2. Default export wrapped in Suspense to satisfy Next.js prerendering
export default function ChatsLink() {
    return (
        <Suspense fallback={
            <Link href="/chat" className={`${button.Light} relative`} aria-label="Chats">
                Chats
            </Link>
        }>
            <ChatsLinkInner />
        </Suspense>
    );
}