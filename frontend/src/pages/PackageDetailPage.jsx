import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  MapPin,
  Pencil,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateShort } from '../components/PackageCard';
import { RatingBreakdown, StarRating } from '../components/StarRating';

export default function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const [userHasBooked, setUserHasBooked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const [seats, setSeats] = useState(1);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/packages/${id}`);
      setPkg(data.package);
      setReviews(data.reviews || []);
      setRatingSummary(data.ratingSummary);
      setUserHasBooked(Boolean(data.userHasBooked));
    } catch (err) {
      setError(err.message || 'Unable to load tour package.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.name || '');
      setContactEmail((prev) => prev || user.email || '');
      setContactPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/packages/${id}` } });
      return;
    }

    setBookingBusy(true);
    try {
      const res = await apiFetch('/bookings', {
        method: 'POST',
        body: {
          packageId: pkg._id,
          seats: Number(seats),
          contactName,
          contactEmail,
          contactPhone,
          specialRequests,
        },
      });
      showToast(
        `Booking confirmed! Reference: ${res.booking.bookingCode}`,
        'success',
        5500
      );
      setSpecialRequests('');
      await loadDetail();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/packages/${id}` } });
      return;
    }

    setReviewBusy(true);
    try {
      if (editingReviewId) {
        const res = await apiFetch(`/reviews/${editingReviewId}`, {
          method: 'PUT',
          body: { rating, title: reviewTitle, comment: reviewComment },
        });
        setReviews((prev) =>
          prev.map((r) => (r._id === editingReviewId ? res.review : r))
        );
        setRatingSummary(res.ratingSummary);
        setEditingReviewId(null);
        showToast('Review updated.', 'success');
      } else {
        const res = await apiFetch(`/packages/${id}/reviews`, {
          method: 'POST',
          body: { rating, title: reviewTitle, comment: reviewComment },
        });
        setReviews((prev) => [res.review, ...prev]);
        setRatingSummary(res.ratingSummary);
        showToast('Thank you! Your review has been published.', 'success');
      }
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const startEditReview = (rev) => {
    setEditingReviewId(rev._id);
    setRating(rev.rating);
    setReviewTitle(rev.title);
    setReviewComment(rev.comment);
  };

  const handleDeleteReview = async (revId) => {
    try {
      const res = await apiFetch(`/reviews/${revId}`, { method: 'DELETE' });
      setReviews((prev) => prev.filter((r) => r._id !== revId));
      setRatingSummary(res.ratingSummary);
      if (editingReviewId === revId) {
        setEditingReviewId(null);
        setReviewTitle('');
        setReviewComment('');
      }
      showToast('Review deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <p style={{ color: 'var(--ink-muted)' }}>Loading tour itinerary & availability...</p>
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="container section">
        <div className="panel">
          <h2 style={{ marginBottom: 8 }}>Tour Not Found</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>{error}</p>
          <Link to="/" className="btn btn-primary">
            Back to Tours
          </Link>
        </div>
      </div>
    );
  }

  const availableSeats = Math.max(0, pkg.seatLimit - pkg.seatsBooked);
  const myExistingReview = user
    ? reviews.find((r) => r.user?._id === user._id || r.user === user._id)
    : null;
  const isAgencyRole = user?.role === 'agency';
  const canSubmitReview =
    isAuthenticated &&
    !isAgencyRole &&
    (!myExistingReview || Boolean(editingReviewId));

  return (
    <div className="container">
      <div style={{ paddingTop: 24 }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--ink-muted)',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          <ArrowLeft size={16} />
          Back to all tour packages
        </Link>
      </div>

      <div className="detail-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <img className="detail-hero-img" src={pkg.coverImage} alt={pkg.title} />

          <div className="panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <span className="role-chip agency">{pkg.category}</span>
              <span className="role-chip">
                {pkg.durationDays} Days / {Math.max(1, pkg.durationDays - 1)} Nights
              </span>
              {userHasBooked && (
                <span className="status-pill confirmed">You have a confirmed booking</span>
              )}
            </div>

            <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 12 }}>
              {pkg.title}
            </h1>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 18,
                color: 'var(--ink-muted)',
                fontSize: '0.92rem',
                marginBottom: 18,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color="var(--primary)" />
                {pkg.destination}, {pkg.country}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={16} color="var(--primary)" />
                {formatDateShort(pkg.startDate)} – {formatDateShort(pkg.endDate)}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={16} color="var(--primary)" />
                {availableSeats} of {pkg.seatLimit} seats remaining
              </span>
            </div>

            <p style={{ color: 'var(--ink)', fontSize: '1rem', lineHeight: 1.7 }}>
              {pkg.description}
            </p>

            {pkg.highlights?.length > 0 && (
              <div style={{ marginTop: 22 }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: 10 }}>Tour Highlights</h3>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 10,
                  }}
                >
                  {pkg.highlights.map((hl) => (
                    <div
                      key={hl}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'var(--bg)',
                        fontSize: '0.9rem',
                      }}
                    >
                      <Check size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="panel">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>Day-by-Day Itinerary</h2>
            <div className="itinerary-list">
              {pkg.itinerary?.map((day) => (
                <div key={day.day} className="itinerary-item">
                  <span className="day-badge">Day {day.day}</span>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 6 }}>{day.title}</h3>
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.93rem', marginBottom: 10 }}>
                    {day.description}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.8rem' }}>
                    {day.activities?.map((act) => (
                      <span
                        key={act}
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {act}
                      </span>
                    ))}
                    {day.meals && (
                      <span style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        Meals: {day.meals}
                      </span>
                    )}
                    {day.accommodation && (
                      <span style={{ color: 'var(--ink-soft)' }}>
                        Stay: {day.accommodation}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Included</h3>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                {pkg.inclusions?.map((item) => (
                  <li key={item} style={{ marginBottom: 6 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Not Included</h3>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                {pkg.exclusions?.map((item) => (
                  <li key={item} style={{ marginBottom: 6 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Reviews & Aggregated Ratings */}
          <div className="panel" id="reviews">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>
              Traveller Reviews & Ratings
            </h2>

            {ratingSummary && <RatingBreakdown ratingSummary={ratingSummary} />}

            {canSubmitReview && (
              <form
                onSubmit={handleReviewSubmit}
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: 18,
                  marginBottom: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.08rem' }}>
                    {editingReviewId ? 'Edit Your Review' : 'Write a Review'}
                  </h3>
                  {editingReviewId && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingReviewId(null);
                        setReviewTitle('');
                        setReviewComment('');
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Your Rating:</span>
                  <StarRating value={rating} onChange={setRating} size={22} />
                </div>

                <div className="field">
                  <label htmlFor="rev-title">Headline</label>
                  <input
                    id="rev-title"
                    className="input"
                    required
                    placeholder="Summarize your trip experience"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="rev-comment">Review</label>
                  <textarea
                    id="rev-comment"
                    className="textarea"
                    rows={3}
                    required
                    placeholder="Share highlights about the guide, itinerary pacing, stays, and value..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />
                </div>

                <div>
                  <button type="submit" className="btn btn-primary" disabled={reviewBusy}>
                    {reviewBusy
                      ? 'Saving...'
                      : editingReviewId
                      ? 'Update Review'
                      : 'Publish Review'}
                  </button>
                </div>
              </form>
            )}

            {!isAuthenticated && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--surface-alt)',
                  marginBottom: 18,
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span>Want to share your experience on this tour?</span>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Sign in to Review
                </Link>
              </div>
            )}

            {reviews.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>
                No reviews yet. Be the first traveller to rate this tour!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {reviews.map((rev) => {
                  const isOwn =
                    user &&
                    (rev.user?._id === user._id || rev.user === user._id || user.role === 'admin');
                  return (
                    <div
                      key={rev._id}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        paddingBottom: 14,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 12,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong>{rev.user?.name || 'Traveller'}</strong>
                            {rev.isVerifiedBooking && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontSize: '0.75rem',
                                  color: 'var(--success)',
                                  fontWeight: 700,
                                }}
                              >
                                <BadgeCheck size={14} /> Verified Booking
                              </span>
                            )}
                            <span style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                              {formatDateShort(rev.createdAt)}
                            </span>
                          </div>
                          <div style={{ margin: '4px 0' }}>
                            <StarRating value={rev.rating} size={15} />
                          </div>
                        </div>

                        {isOwn && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => startEditReview(rev)}
                              title="Edit review"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteReview(rev._id)}
                              title="Delete review"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                      <h4 style={{ margin: '6px 0 4px', fontSize: '0.98rem' }}>{rev.title}</h4>
                      <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem' }}>{rev.comment}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Booking Panel */}
        <aside className="panel sticky-booking">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <div>
              <span style={{ fontSize: '2rem', fontWeight: 800 }}>
                {formatCurrency(pkg.price)}
              </span>
              <span style={{ color: 'var(--ink-soft)', fontSize: '0.88rem' }}> / seat</span>
            </div>
            <span className={`status-pill ${availableSeats > 0 ? 'confirmed' : 'cancelled'}`}>
              {availableSeats > 0 ? `${availableSeats} seats left` : 'Sold Out'}
            </span>
          </div>

          <div
            style={{
              background: 'var(--bg)',
              borderRadius: 12,
              padding: 12,
              fontSize: '0.86rem',
              color: 'var(--ink-muted)',
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Clock size={14} /> Duration
              </span>
              <strong style={{ color: 'var(--ink)' }}>{pkg.durationDays} Days</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} /> Departure
              </span>
              <strong style={{ color: 'var(--ink)' }}>{formatDateShort(pkg.startDate)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Operated by</span>
              <strong style={{ color: 'var(--primary)' }}>
                {pkg.agency?.agencyName || pkg.agency?.name}
              </strong>
            </div>
          </div>

          {isAgencyRole ? (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--surface-alt)',
                fontSize: '0.88rem',
                color: 'var(--ink-muted)',
                display: 'flex',
                gap: 8,
              }}
            >
              <ShieldAlert size={18} style={{ flexShrink: 0 }} />
              <span>
                You are signed in as an <strong>Agency</strong>. Switch to a Traveller account to
                book packages.
              </span>
            </div>
          ) : (
            <form onSubmit={handleBookSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label htmlFor="book-seats">Number of Seats</label>
                <input
                  id="book-seats"
                  className="input"
                  type="number"
                  min={1}
                  max={Math.max(1, availableSeats)}
                  disabled={availableSeats === 0}
                  value={seats}
                  onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>

              <div className="field">
                <label htmlFor="book-name">Lead Traveller Name</label>
                <input
                  id="book-name"
                  className="input"
                  required
                  placeholder="Full name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="book-email">Contact Email</label>
                <input
                  id="book-email"
                  className="input"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="book-phone">Phone (optional)</label>
                <input
                  id="book-phone"
                  className="input"
                  placeholder="+1 555 0100"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="book-notes">Special Requests (optional)</label>
                <input
                  id="book-notes"
                  className="input"
                  placeholder="Dietary preferences, pickup notes..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                />
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>
                  Total ({seats} {seats === 1 ? 'seat' : 'seats'})
                </span>
                <strong style={{ fontSize: '1.35rem' }}>
                  {formatCurrency(pkg.price * seats)}
                </strong>
              </div>

              <button
                type="submit"
                className="btn btn-accent"
                style={{ width: '100%', padding: '12px 18px' }}
                disabled={bookingBusy || availableSeats === 0 || seats > availableSeats}
              >
                {availableSeats === 0
                  ? 'Sold Out'
                  : bookingBusy
                  ? 'Confirming Reservation...'
                  : isAuthenticated
                  ? 'Confirm & Book Now'
                  : 'Sign in to Book'}
              </button>

              {seats > availableSeats && availableSeats > 0 && (
                <p style={{ color: 'var(--danger)', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <X size={14} /> Only {availableSeats} seat(s) available.
                </p>
              )}
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
