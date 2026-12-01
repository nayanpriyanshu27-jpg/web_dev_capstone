import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  DollarSign,
  ExternalLink,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateShort } from '../components/PackageCard';
import PackageFormModal from '../components/PackageFormModal';

export default function AgencyDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [saveBusy, setSaveBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, packagesRes, bookingsRes] = await Promise.all([
        apiFetch('/bookings/agency/analytics'),
        apiFetch('/packages/agency/mine'),
        apiFetch('/bookings/agency'),
      ]);
      setAnalytics(analyticsRes);
      setPackages(packagesRes.packages || []);
      setBookings(bookingsRes.bookings || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSavePackage = async (payload) => {
    setSaveBusy(true);
    try {
      if (editingPkg) {
        await apiFetch(`/packages/${editingPkg._id}`, {
          method: 'PUT',
          body: payload,
        });
        showToast('Tour package updated successfully.', 'success');
      } else {
        await apiFetch('/packages', {
          method: 'POST',
          body: payload,
        });
        showToast('New tour package published!', 'success');
      }
      setModalOpen(false);
      setEditingPkg(null);
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaveBusy(false);
    }
  };

  const handleDeletePackage = async (pkg) => {
    if (!window.confirm(`Delete "${pkg.title}"? This action cannot be undone.`)) return;
    try {
      await apiFetch(`/packages/${pkg._id}`, { method: 'DELETE' });
      showToast('Package deleted.', 'info');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelBooking = async (booking) => {
    if (
      !window.confirm(
        `Cancel booking ${booking.bookingCode} (${booking.seats} seats) for ${booking.contactName}?`
      )
    ) {
      return;
    }
    try {
      await apiFetch(`/bookings/${booking._id}/cancel`, {
        method: 'PATCH',
        body: { reason: 'Cancelled by agency' },
      });
      showToast('Booking cancelled and seats restored.', 'info');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const overview = analytics?.overview || {};
  const monthlyRevenue = analytics?.monthlyRevenue || [];
  const maxMonthRev = Math.max(1, ...monthlyRevenue.map((m) => m.revenue));
  const filteredBookings = bookings.filter((b) =>
    bookingFilter === 'all' ? true : b.status === bookingFilter
  );

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <span className="role-chip agency" style={{ marginBottom: 6, display: 'inline-block' }}>
            Agency Studio
          </span>
          <h1 style={{ fontSize: '2rem' }}>{user?.agencyName || user?.name}</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Manage tour packages, track live seat occupancy, and monitor confirmed revenue.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-accent"
          onClick={() => {
            setEditingPkg(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} />
          New Tour Package
        </button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <DollarSign size={15} color="var(--primary)" /> Confirmed Revenue
          </div>
          <div className="kpi-value">{formatCurrency(overview.totalRevenue)}</div>
          <div className="kpi-sub">
            {overview.confirmedBookings || 0} confirmed · {overview.cancelledBookings || 0} cancelled
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={15} color="var(--primary)" /> Seats Sold & Occupancy
          </div>
          <div className="kpi-value">{overview.totalSeatsSold || 0} seats</div>
          <div className="kpi-sub">{overview.occupancyRate || 0}% capacity filled across tours</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Briefcase size={15} color="var(--primary)" /> Active Packages
          </div>
          <div className="kpi-value">{overview.publishedPackages || 0}</div>
          <div className="kpi-sub">{overview.totalPackages || 0} total packages</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Star size={15} color="#f59e0b" /> Average Rating
          </div>
          <div className="kpi-value">
            {overview.averageRating > 0 ? `${overview.averageRating.toFixed(1)} ★` : 'No ratings'}
          </div>
          <div className="kpi-sub">Aggregated from verified & guest reviews</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          <BarChart3 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Revenue & Package Breakdown
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'packages' ? 'active' : ''}`}
          onClick={() => setTab('packages')}
        >
          <Briefcase size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Tour Packages ({packages.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          <CalendarCheck size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading agency analytics...</p>
      ) : (
        <>
          {tab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="panel">
                <h2 style={{ fontSize: '1.3rem', marginBottom: 8 }}>Monthly Revenue Trend</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginBottom: 14 }}>
                  Confirmed booking revenue grouped by month via MongoDB aggregation.
                </p>

                {monthlyRevenue.length === 0 ? (
                  <p style={{ color: 'var(--ink-soft)' }}>No confirmed booking revenue recorded yet.</p>
                ) : (
                  <div className="bar-chart">
                    {monthlyRevenue.map((item) => {
                      const heightPct = Math.max(12, Math.round((item.revenue / maxMonthRev) * 100));
                      return (
                        <div key={item.month} className="bar-col">
                          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                            {formatCurrency(item.revenue)}
                          </span>
                          <div
                            className="bar-fill"
                            style={{ height: `${heightPct}%` }}
                            title={`${item.month}: ${formatCurrency(item.revenue)} (${item.seats} seats)`}
                          />
                          <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            {item.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="panel">
                <h2 style={{ fontSize: '1.3rem', marginBottom: 14 }}>
                  Revenue & Occupancy by Package
                </h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Tour Package</th>
                        <th>Status</th>
                        <th>Seats Booked</th>
                        <th>Confirmed Bookings</th>
                        <th>Rating</th>
                        <th>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.packageBreakdown || []).map((row) => (
                        <tr key={row._id}>
                          <td>
                            <Link to={`/packages/${row._id}`} style={{ fontWeight: 700 }}>
                              {row.title}
                            </Link>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                              {row.destination}, {row.country} · {formatDateShort(row.startDate)}
                            </div>
                          </td>
                          <td>
                            <span className={`status-pill ${row.status}`}>{row.status}</span>
                          </td>
                          <td>
                            {row.seatsBooked} / {row.seatLimit}
                          </td>
                          <td>{row.confirmedBookingsCount}</td>
                          <td>
                            {row.reviewCount > 0
                              ? `${row.averageRating.toFixed(1)} ★ (${row.reviewCount})`
                              : '—'}
                          </td>
                          <td style={{ fontWeight: 700 }}>{formatCurrency(row.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'packages' && (
            <div className="panel">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title & Destination</th>
                      <th>Dates & Duration</th>
                      <th>Price</th>
                      <th>Seats</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.map((pkg) => (
                      <tr key={pkg._id}>
                        <td>
                          <strong>{pkg.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                            {pkg.destination}, {pkg.country} · {pkg.category}
                          </div>
                        </td>
                        <td>
                          {formatDateShort(pkg.startDate)}
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                            {pkg.durationDays} days
                          </div>
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(pkg.price)}</td>
                        <td>
                          {pkg.seatsBooked} / {pkg.seatLimit}
                        </td>
                        <td>
                          <span className={`status-pill ${pkg.status}`}>{pkg.status}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <Link
                              to={`/packages/${pkg._id}`}
                              className="btn btn-outline btn-sm"
                              title="View public page"
                            >
                              <ExternalLink size={14} />
                            </Link>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setEditingPkg(pkg);
                                setModalOpen(true);
                              }}
                              title="Edit package"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeletePackage(pkg)}
                              title="Delete package"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="panel">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                  gap: 12,
                }}
              >
                <h2 style={{ fontSize: '1.25rem' }}>Traveller Reservations</h2>
                <select
                  className="select"
                  style={{ width: 190 }}
                  value={bookingFilter}
                  onChange={(e) => setBookingFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">Confirmed Only</option>
                  <option value="cancelled">Cancelled Only</option>
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Booking Ref</th>
                      <th>Traveller</th>
                      <th>Tour Package</th>
                      <th>Seats</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b._id}>
                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{b.bookingCode}</td>
                        <td>
                          <strong>{b.contactName}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                            {b.contactEmail}
                          </div>
                        </td>
                        <td>
                          {b.package?.title}
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                            {formatDateShort(b.package?.startDate)}
                          </div>
                        </td>
                        <td>{b.seats}</td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(b.totalPrice)}</td>
                        <td>
                          <span className={`status-pill ${b.status}`}>{b.status}</span>
                        </td>
                        <td>
                          {b.status === 'confirmed' ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancelBooking(b)}
                            >
                              <XCircle size={13} /> Cancel
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <PackageFormModal
          initialPackage={editingPkg}
          busy={saveBusy}
          onClose={() => {
            setModalOpen(false);
            setEditingPkg(null);
          }}
          onSave={handleSavePackage}
        />
      )}
    </div>
  );
}
