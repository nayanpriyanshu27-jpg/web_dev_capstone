import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Star, ArrowRight } from 'lucide-react';

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PackageCard({ pkg }) {
  const availableSeats =
    pkg.availableSeats !== undefined
      ? pkg.availableSeats
      : Math.max(0, (pkg.seatLimit || 0) - (pkg.seatsBooked || 0));

  const seatBadgeClass =
    availableSeats === 0 ? 'soldout' : availableSeats <= 5 ? 'low' : '';

  return (
    <article className="card">
      <Link to={`/packages/${pkg._id}`} className="package-media">
        <img src={pkg.coverImage} alt={pkg.title} loading="lazy" />
        <span className="package-category">{pkg.category}</span>
        <span className={`seat-badge ${seatBadgeClass}`}>
          {availableSeats === 0 ? 'Sold Out' : `${availableSeats} seats left`}
        </span>
      </Link>

      <div className="card-body">
        <div className="meta-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
            <MapPin size={14} color="var(--primary)" />
            {pkg.destination}, {pkg.country}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: 'var(--ink)' }}>
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            {pkg.reviewCount > 0 ? `${pkg.averageRating.toFixed(1)} (${pkg.reviewCount})` : 'New'}
          </span>
        </div>

        <Link to={`/packages/${pkg._id}`}>
          <h3 className="card-title">{pkg.title}</h3>
        </Link>

        <p className="card-summary">{pkg.summary}</p>

        <div className="meta-row" style={{ fontSize: '0.8rem', marginTop: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Clock size={13} />
            {pkg.durationDays} Days
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={13} />
            {formatDateShort(pkg.startDate)}
          </span>
        </div>

        <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
          By <strong>{pkg.agency?.agencyName || pkg.agency?.name || 'Verified Agency'}</strong>
        </div>

        <div className="card-footer">
          <div className="price-tag">
            <span className="price-amount">{formatCurrency(pkg.price)}</span>
            <span className="price-unit">per traveller</span>
          </div>
          <Link to={`/packages/${pkg._id}`} className="btn btn-primary btn-sm">
            Explore
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
