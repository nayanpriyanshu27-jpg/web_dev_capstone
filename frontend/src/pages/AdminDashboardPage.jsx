import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, Users, Briefcase, DollarSign, Star } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateShort } from '../components/PackageCard';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [overviewData, setOverviewData] = useState(null);
  const [users, setUsers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, usr, pkg, bkg] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch('/admin/users'),
        apiFetch('/admin/packages'),
        apiFetch('/admin/bookings'),
      ]);
      setOverviewData(ov);
      setUsers(usr.users || []);
      setPackages(pkg.packages || []);
      setBookings(bkg.bookings || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const toggleUserActive = async (u) => {
    try {
      const res = await apiFetch(`/admin/users/${u._id}/status`, {
        method: 'PATCH',
        body: { isActive: !u.isActive },
      });
      setUsers((prev) => prev.map((item) => (item._id === u._id ? res.user : item)));
      showToast(`${u.name} ${res.user.isActive ? 'activated' : 'suspended'}.`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const changePackageStatus = async (pkgId, status) => {
    try {
      const res = await apiFetch(`/admin/packages/${pkgId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setPackages((prev) => prev.map((p) => (p._id === pkgId ? res.package : p)));
      showToast(`Package status set to ${status}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteReviewAdmin = async (revId) => {
    try {
      await apiFetch(`/reviews/${revId}`, { method: 'DELETE' });
      showToast('Review removed and package rating recalculated.', 'info');
      await loadAdmin();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const ov = overviewData?.overview || {};

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <span className="role-chip admin" style={{ marginBottom: 6, display: 'inline-block' }}>
            Platform Administration
          </span>
          <h1 style={{ fontSize: '2rem' }}>Admin Console</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Monitor platform revenue, manage agencies & travellers, and moderate packages and reviews.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <DollarSign size={15} color="var(--primary)" /> Platform GMV
          </div>
          <div className="kpi-value">{formatCurrency(ov.platformRevenue)}</div>
          <div className="kpi-sub">{ov.confirmedBookings || 0} confirmed bookings</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={15} color="var(--primary)" /> Total Accounts
          </div>
          <div className="kpi-value">{ov.totalUsers || 0}</div>
          <div className="kpi-sub">
            {ov.users?.traveller || 0} travellers · {ov.users?.agency || 0} agencies
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Briefcase size={15} color="var(--primary)" /> Packages
          </div>
          <div className="kpi-value">{ov.totalPackages || 0}</div>
          <div className="kpi-sub">{ov.packages?.published || 0} published</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Star size={15} color="#f59e0b" /> Reviews
          </div>
          <div className="kpi-value">{ov.totalReviews || 0}</div>
          <div className="kpi-sub">{ov.totalSeatsBooked || 0} total seats reserved</div>
        </div>
      </div>

      <div className="tabs">
        {[
          ['overview', 'Leaderboard & Reviews'],
          ['users', `Users (${users.length})`],
          ['packages', `All Packages (${packages.length})`],
          ['bookings', `All Bookings (${bookings.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading platform data...</p>
      ) : (
        <>
          {tab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
              <div className="panel">
                <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Top Performing Agencies</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Agency</th>
                        <th>Bookings</th>
                        <th>Seats</th>
                        <th>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(overviewData?.topAgencies || []).map((ag) => (
                        <tr key={ag._id}>
                          <td>
                            <strong>{ag.agencyName || ag.name}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                              {ag.email}
                            </div>
                          </td>
                          <td>{ag.bookings}</td>
                          <td>{ag.seatsSold}</td>
                          <td style={{ fontWeight: 700 }}>{formatCurrency(ag.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Recent Reviews Moderation</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(overviewData?.recentReviews || []).map((rev) => (
                    <div
                      key={rev._id}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        paddingBottom: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                          {rev.user?.name} · {rev.rating} ★ on{' '}
                          <Link to={`/packages/${rev.package?._id}`} style={{ color: 'var(--primary)' }}>
                            {rev.package?.title}
                          </Link>
                        </div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                          {rev.title}: {rev.comment}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteReviewAdmin(rev._id)}
                        title="Remove review"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="panel">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name & Email</th>
                      <th>Role</th>
                      <th>Agency / Location</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <strong>{u.name}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>{u.email}</div>
                        </td>
                        <td>
                          <span className={`role-chip ${u.role}`}>{u.role}</span>
                        </td>
                        <td>{u.agencyName || u.location || '—'}</td>
                        <td>
                          <span className={`status-pill ${u.isActive ? 'active' : 'suspended'}`}>
                            {u.isActive ? 'active' : 'suspended'}
                          </span>
                        </td>
                        <td>
                          {u.role !== 'admin' ? (
                            <button
                              type="button"
                              className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-outline'}`}
                              onClick={() => toggleUserActive(u)}
                            >
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                              <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} /> Protected
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'packages' && (
            <div className="panel">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Package</th>
                      <th>Agency</th>
                      <th>Price</th>
                      <th>Seats</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link to={`/packages/${p._id}`} style={{ fontWeight: 700 }}>
                            {p.title}
                          </Link>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                            {p.destination}, {p.country}
                          </div>
                        </td>
                        <td>{p.agency?.agencyName || p.agency?.name}</td>
                        <td>{formatCurrency(p.price)}</td>
                        <td>
                          {p.seatsBooked} / {p.seatLimit}
                        </td>
                        <td>
                          <select
                            className="select"
                            style={{ width: 140, padding: '6px 10px' }}
                            value={p.status}
                            onChange={(e) => changePackageStatus(p._id, e.target.value)}
                          >
                            <option value="published">published</option>
                            <option value="draft">draft</option>
                            <option value="archived">archived</option>
                          </select>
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
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Booking Ref</th>
                      <th>Traveller</th>
                      <th>Package</th>
                      <th>Agency</th>
                      <th>Seats</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td style={{ fontWeight: 700 }}>{b.bookingCode}</td>
                        <td>{b.traveller?.name || b.contactName}</td>
                        <td>
                          {b.package?.title}
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                            {formatDateShort(b.package?.startDate)}
                          </div>
                        </td>
                        <td>{b.agency?.agencyName || b.agency?.name}</td>
                        <td>{b.seats}</td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(b.totalPrice)}</td>
                        <td>
                          <span className={`status-pill ${b.status}`}>{b.status}</span>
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
    </div>
  );
}
