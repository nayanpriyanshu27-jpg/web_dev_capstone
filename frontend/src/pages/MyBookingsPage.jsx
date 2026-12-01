import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, MessageSquarePlus, Ticket, XCircle } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateShort } from '../components/PackageCard';

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/bookings/${cancelTarget._id}/cancel`, {
        method: 'PATCH',
        body: { reason: cancelReason || 'Cancelled by traveller' },
      });
      setBookings((prev) =>
        prev.map((b) => (b._id === cancelTarget._id ? res.booking : b))
      );
      showToast('Booking cancelled and seats released.', 'info');
      setCancelTarget(null);
      setCancelReason('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const visibleBookings = bookings.filter((b) =>
    filter === 'all' ? true : b.status === filter
  );

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalSpent = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: '2rem' }}>My Bookings</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Track upcoming departures, review trips, or cancel reservations to release seats.
          </p>
        </div>
        <Link to="/" className="btn btn-primary">
          Browse More Tours
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Reservations</div>
          <div className="kpi-value">{confirmedCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Bookings</div>
          <div className="kpi-value">{bookings.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Confirmed Spend</div>
          <div className="kpi-value">{formatCurrency(totalSpent)}</div>
        </div>
      </div>

      <div className="tabs">
        {['all', 'confirmed', 'cancelled'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab === 'all' ? 'All Bookings' : tab === 'confirmed' ? 'Confirmed' : 'Cancelled'}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading your reservations...</p>
      ) : visibleBookings.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <Ticket size={34} color="var(--ink-soft)" style={{ marginBottom: 10 }} />
          <h3 style={{ marginBottom: 6 }}>No bookings found</h3>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
            Ready for your next adventure? Explore packages with open seats.
          </p>
          <Link to="/" className="btn btn-accent">
            Explore Tours
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {visibleBookings.map((booking) => (
            <div
              key={booking._id}
              className="panel"
              style={{
                display: 'grid',
                gridTemplateColumns: '140px 1fr auto',
                gap: 20,
                alignItems: 'center',
              }}
            >
              <img
                src={booking.package?.coverImage}
                alt={booking.package?.title}
                style={{
                  width: 140,
                  height: 105,
                  objectFit: 'cover',
                  borderRadius: 12,
                }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--primary)' }}>
                    {booking.bookingCode}
                  </span>
                  <span className={`status-pill ${booking.status}`}>{booking.status}</span>
                </div>

                <Link to={`/packages/${booking.package?._id}`}>
                  <h3 style={{ fontSize: '1.18rem' }}>{booking.package?.title}</h3>
                </Link>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 16,
                    fontSize: '0.86rem',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} />
                    {booking.package?.destination}, {booking.package?.country}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} />
                    {formatDateShort(booking.package?.startDate)}
                  </span>
                  <span>
                    <strong>{booking.seats}</strong> {booking.seats === 1 ? 'seat' : 'seats'} ·{' '}
                    <strong>{formatCurrency(booking.totalPrice)}</strong>
                  </span>
                </div>

                {booking.cancellationReason && booking.status === 'cancelled' && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--danger)' }}>
                    Reason: {booking.cancellationReason}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <Link
                  to={`/packages/${booking.package?._id}#reviews`}
                  className="btn btn-outline btn-sm"
                >
                  <MessageSquarePlus size={14} />
                  View / Review
                </Link>
                {booking.status === 'confirmed' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setCancelTarget(booking)}
                  >
                    <XCircle size={14} />
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {cancelTarget && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <h2 style={{ fontSize: '1.4rem', marginBottom: 8 }}>Cancel Booking?</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginBottom: 16 }}>
              Cancelling <strong>{cancelTarget.bookingCode}</strong> for{' '}
              <strong>{cancelTarget.package?.title}</strong> will immediately release{' '}
              <strong>{cancelTarget.seats}</strong> seat(s) back to availability.
            </p>
            <div className="field" style={{ marginBottom: 18 }}>
              <label htmlFor="cancel-reason">Cancellation Reason (optional)</label>
              <input
                id="cancel-reason"
                className="input"
                placeholder="e.g. Dates changed"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setCancelTarget(null)}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={handleConfirmCancel}
              >
                {busy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
