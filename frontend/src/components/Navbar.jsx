import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, Briefcase, CalendarCheck, ShieldCheck, LogOut, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Compass size={20} />
          </span>
          <span>TravelMate</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Compass size={16} />
            Explore Tours
          </NavLink>

          {isAuthenticated && user?.role === 'traveller' && (
            <NavLink
              to="/my-bookings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <CalendarCheck size={16} />
              My Bookings
            </NavLink>
          )}

          {isAuthenticated && user?.role === 'agency' && (
            <NavLink
              to="/agency/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Briefcase size={16} />
              Agency Dashboard
            </NavLink>
          )}

          {isAuthenticated && user?.role === 'admin' && (
            <>
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck size={16} />
                Admin Console
              </NavLink>
              <NavLink
                to="/my-bookings"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <CalendarCheck size={16} />
                Bookings
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <div className="user-pill">
                <span className="user-avatar">{initial}</span>
                <span style={{ fontWeight: 600 }}>{user.agencyName || user.name}</span>
                <span className={`role-chip ${user.role}`}>{user.role}</span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                <LogIn size={15} />
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <UserPlus size={15} />
                Join TravelMate
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
