import reviewsData from '../data/googleReviews.json';

// Compact Google rating for the top of service and contact pages, where ad
// visitors land. Reads the same daily-refreshed data as the reviews carousel, so
// the rating, count and quote always match Google.
const pickQuote = (reviews = []) => {
  const complete = reviews.filter(
    (r) => r && r.rating === 5 && r.text && !r.text.trim().endsWith('…') && r.text.length <= 160
  );
  complete.sort((a, b) => a.text.length - b.text.length);
  return complete[0] || null;
};

const ReviewBadge = () => {
  const { averageRating, totalReviews, profileUrl, reviews } = reviewsData;
  if (!averageRating || !totalReviews) return null;
  const quote = pickQuote(reviews);
  const firstName = quote && quote.name ? quote.name.split(' ')[0] : '';

  return (
    <div className="mt-6 flex flex-col items-center gap-2" data-testid="review-badge">
      <a
        href={profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 hover:bg-white/20 transition"
        aria-label={`Rated ${Number(averageRating).toFixed(1)} out of 5 from ${totalReviews} Google reviews`}
      >
        <span className="text-yellow-400 tracking-wider" aria-hidden="true">★★★★★</span>
        <span className="text-white font-bold">{Number(averageRating).toFixed(1)}</span>
        <span className="text-blue-100 text-sm">from {totalReviews} Google reviews</span>
      </a>
      {quote && (
        <p className="text-blue-100 text-sm italic max-w-xl">
          &ldquo;{quote.text.trim()}&rdquo;{firstName && <span className="not-italic text-blue-200"> &ndash; {firstName}</span>}
        </p>
      )}
    </div>
  );
};

export default ReviewBadge;
