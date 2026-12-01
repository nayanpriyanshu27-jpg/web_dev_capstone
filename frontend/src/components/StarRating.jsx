import { Star } from 'lucide-react';

export function StarRating({ value = 0, onChange, size = 16 }) {
  const interactive = typeof onChange === 'function';

  return (
    <span className="stars" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const diff = value - (star - 1);
        const isFull = interactive ? star <= Math.round(value) : diff >= 0.75;
        const isHalf = !interactive && !isFull && diff >= 0.25;

        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            style={{
              position: 'relative',
              background: 'none',
              border: 'none',
              padding: interactive ? '2px' : 0,
              cursor: interactive ? 'pointer' : 'default',
              color: isFull ? '#f59e0b' : '#d6d0c4',
              display: 'inline-flex',
              width: size + (interactive ? 4 : 0),
              height: size + (interactive ? 4 : 0),
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-label={interactive ? `Rate ${star} stars` : undefined}
          >
            <Star size={size} fill={isFull ? 'currentColor' : 'none'} />
            {isHalf && (
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: '50%',
                  height: '100%',
                  overflow: 'hidden',
                  color: '#f59e0b',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Star size={size} fill="currentColor" style={{ flexShrink: 0 }} />
              </span>
            )}
          </button>
        );
      })}
    </span>
  );
}

export function RatingBreakdown({ ratingSummary }) {
  const { averageRating = 0, reviewCount = 0, distribution = {} } = ratingSummary || {};

  return (
    <div className="rating-overview">
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '2.6rem', fontWeight: 800, lineHeight: 1 }}>
          {averageRating > 0 ? averageRating.toFixed(1) : 'New'}
        </div>
        <div style={{ margin: '8px 0 4px' }}>
          <StarRating value={averageRating} size={18} />
        </div>
        <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = distribution[star] || 0;
          const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
          return (
            <div key={star} className="dist-row">
              <span style={{ fontWeight: 600 }}>{star} ★</span>
              <div className="dist-track">
                <div className="dist-fill" style={{ width: `${pct}%` }} />
              </div>
              <span style={{ color: 'var(--ink-soft)', textAlign: 'right' }}>{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
