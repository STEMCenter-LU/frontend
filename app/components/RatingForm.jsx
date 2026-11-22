'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RatingForm({ seller }) {
    const router = useRouter();
    const [pickedRating, setPickedRating] = useState(null);
    const [comment, setComment] = useState('');
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        if (pickedRating === null || !seller?._id) return;

        const res = await fetch('/api/rating', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                reviewee: seller._id,
                rating: pickedRating,
                comment,
            }),
        });

        if (!res.ok) {
            setError(await res.text());
            return;
        }

        setError('');
        setPickedRating(null);
        setComment('');
        router.refresh();
    }

    return (
        <form onSubmit={handleSubmit}>
            {[1, 2, 3, 4, 5].map((num) => (
                <label key={num}>
                    <input
                        type="radio"
                        name="rating"
                        value={num}
                        checked={pickedRating === num}
                        onChange={() => setPickedRating(num)}
                    />
                    {num}
                </label>
            ))}

            <textarea
                placeholder="Optional comment"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
            />

            {error && <p>{error}</p>}

            <button type="submit" disabled={pickedRating === null}>Submit</button>
        </form>
    );
}