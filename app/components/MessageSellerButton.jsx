'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function MessageSellerButton({ listingId, isOwner }) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false); // <-- ADDED

    async function handleMessageClick() {
        if (isOwner) return;
        setIsLoading(true);

        try {
            const res = await fetch('/api/groupchat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ listing: listingId })
            });

            const responseText = await res.text();
            console.log("Chat API Response Status:", res.status);
            console.log("Chat API Response Body:", responseText);

            if (res.ok) {
                const data = JSON.parse(responseText);
                router.push(`/chat/${data._id}`);
                return;
            }

            if (res.status === 409) {
                const existingRes = await fetch(`/api/groupchat/listing/${listingId}`);
                if (existingRes.ok) {
                    const existingData = await existingRes.json();
                    router.push(`/chat/${existingData._id}`);
                    return;
                }
            }

            throw new Error(`Failed to open chat: ${res.status} - ${responseText}`);
            
        } catch (err) {
            console.error("Chat Error:", err);
            alert(err.message || 'Could not open chat.');
        } finally {
            setIsLoading(false); // <-- ADDED
        }
    }

    if (isOwner) return null;

    return (
        <button 
            onClick={handleMessageClick} 
            disabled={isLoading} // <-- ADDED
            className="bg-primary text-on-primary px-4 py-2 rounded hover:bg-primary-hover disabled:bg-border disabled:cursor-not-allowed"
        >
            {isLoading ? 'Opening...' : 'Message Seller'}
        </button>
    );
}