'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RatingForm({ sellerId, name }) {
    const router = useRouter();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!rating || rating < 1 || rating > 5) {
            setError('Please select a rating between 1 and 5.');
            return;
        }

        setIsSubmitting(true);

        try {
            const res = await fetch('/api/rating', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    reviewee: sellerId,
                    rating: Number(rating),
                    comment: comment.trim(),
                }),
            });

            if (res.ok) {
                setSuccess('Rating submitted successfully!');
                setRating(0);
                setComment('');
                //refreshing the router to update the values 
                router.refresh(); 
            } else if (res.status === 403) {
                // the service says no when there's no sale between you, or you've rated them already
                setError(`You can only rate ${name} once, after a sale between you.`);
            } else {
                const errorData = await res.json().catch(() => ({}));
                setError(errorData.error || 'Failed to submit rating.');
            }
        } catch {
            setError('Network error while submitting rating.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="rating-form">
            <h3>Rate {name}</h3>

            {error && <p className="rating-error">{error}</p>}
            {success && <p className="rating-success">{success}</p>}

            <div>
                <label>Rating *</label>
                <div style={{ display: 'flex', gap: '1em', flexWrap: 'wrap' }}>
                    {[1, 2, 3, 4, 5].map((val) => (
                        <label key={val} style={{ display: 'flex', alignItems: 'center', fontSize: '1em' }}>
                            <input
                                type="radio"
                                name="rating"
                                value={val}
                                checked={rating === val}
                                onChange={(e) => setRating(Number(e.target.value))}
                                required
                            />
                            {val} ★
                        </label>
                    ))}
                </div>
            </div>

            <div>
                <label htmlFor="comment">Comment (Optional)</label>
                <textarea
                    id="comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="Share your experience..."
                />
            </div>

            <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Rating'}
            </button>
        </form>
    );
}