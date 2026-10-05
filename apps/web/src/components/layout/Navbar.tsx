import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/auth-context';
import { DEMO_ROLE_HOME, DEMO_SWITCHER_ROLES, demoNotifications } from '../../lib/demo-data';
import { apiClient } from '../../services/api-client';
import {
  HeartHandshake,
  Bell,
  LogOut,
  Sparkles,
  ChevronDown,
  ToggleLeft,
  ToggleRight,
  LogIn,
  UserPlus,
  User,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout, quickLogin, demoMode, demoModeAvailable, setDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [demoError, setDemoError] = useState<string | null>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotifications();
    // demoMode is a dependency: toggling demo on/off changes which notification
    // source is authoritative, so the bell must be recomputed.
  }, [user, demoMode]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    // Demo mode short-circuits to the fabricated feed and never hits the API, so
    // the bell is populated for every demo persona.
    if (demoMode) {
      const demoNotifs = demoNotifications(user.role);
      setNotifications(demoNotifs);
      setUnreadCount(demoNotifs.filter((n: any) => !n.isRead).length);
      return;
    }

    try {
      const res = await apiClient.get('/notifications/mine');
      setNotifications(res.data || []);
      setUnreadCount((res.data || []).filter((n: any) => !n.isRead).length);
    } catch {
      // Non-demo session: a failed request means an empty bell. Fabricated
      // notifications must never be shown to someone browsing real data.
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const markAllRead = async () => {
    if (!demoMode) {
      try {
        await apiClient.post('/notifications/read-all');
      } catch {
        // Best effort — the local read-state update below still applies.
      }
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleQuickSwitch = async (role: string) => {
    setDemoError(null);
    try {
      // quickLogin re-enables demo mode internally, so switching personas always
      // lands on the fabricated dataset.
      await quickLogin(role);
    } catch (err: any) {
      // Keep the current session and explain why the switch failed instead of doing
      // nothing (or faking a session with a bogus token).
      setDemoError(err?.message || 'Demo sign-in failed.');
      return;
    }
    navigate(DEMO_ROLE_HOME[role] || '/');
  };

  const roleLabel = (role: string) =>
    role
      .replace('_', ' ')
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase());

  const roleBadgeColors: Record<string, string> = {
    DONOR: 'bg-orange-100 text-orange-800',
    CENTRAL_NGO: 'bg-emerald-100 text-emerald-800',
    REGISTERED_ORGANISATION: 'bg-blue-100 text-blue-800',
    VOLUNTEER: 'bg-amber-100 text-amber-800',
    PUBLIC_USER: 'bg-purple-100 text-purple-800',
    PLATFORM_ADMIN: 'bg-rose-100 text-rose-800',
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      {/* ── Demo Mode Switcher Bar ── */}
      {demoMode && demoModeAvailable && (
        <div className="bg-slate-900 text-white px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="text-amber-400 font-semibold uppercase tracking-wider">
              Demo Mode
            </span>
            <span className="text-slate-400 hidden sm:inline">
              — Sample data, switch stakeholder instantly:
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {DEMO_SWITCHER_ROLES.map(({ role, label, active }) => (
              <button
                key={role}
                onClick={() => handleQuickSwitch(role)}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition ${
                  user?.role === role
                    ? `${active} text-white shadow-sm`
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}

            {/* Exit Demo Mode button — switches to live database data. */}
            <button
              onClick={() => setDemoMode(false)}
              title="Exit Demo Mode — show real database data"
              className="ml-2 flex items-center gap-1 px-2.5 py-0.5 rounded bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold transition"
            >
              <ToggleRight className="w-3.5 h-3.5" />
              Exit Demo
            </button>

            {demoError && (
              <span
                title={demoError}
                className="ml-2 max-w-xs truncate px-2 py-0.5 rounded bg-rose-600 text-white text-xs font-semibold"
              >
                {demoError}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Main Nav Bar ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-slate-900 tracking-tight">
                Share<span className="text-brand-600">Plate</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase font-semibold text-slate-400 tracking-wider leading-none">
                Food Rescue Network
              </span>
            </div>
          </Link>

          {/* Center navigation links */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" label="How It Works" active={location.pathname === '/'} />
            <NavLink to="/marketplace" label="Surplus Marketplace" active={location.pathname.startsWith('/marketplace')} />
            <NavLink to="/impact" label="Impact & Traceability" active={location.pathname === '/impact'} />

            {/* Role-specific link */}
            {user?.role === 'DONOR' && (
              <NavLink to="/donor" label="My Donations" active={location.pathname.startsWith('/donor')} highlight />
            )}
            {user?.role === 'CENTRAL_NGO' && (
              <NavLink to="/ngo" label="NGO Control Hub" active={location.pathname.startsWith('/ngo')} highlight />
            )}
            {user?.role === 'REGISTERED_ORGANISATION' && (
              <NavLink to="/organisation" label="Organisation Hub" active={location.pathname.startsWith('/organisation')} highlight />
            )}
            {user?.role === 'VOLUNTEER' && (
              <NavLink to="/volunteer" label="My Deliveries" active={location.pathname.startsWith('/volunteer')} highlight />
            )}
            {user?.role === 'PLATFORM_ADMIN' && (
              <NavLink to="/admin" label="Admin Panel" active={location.pathname.startsWith('/admin')} highlight />
            )}
          </nav>

          {/* Right side: notifications + user */}
          <div className="flex items-center gap-2">
            {/* Notification Bell — only when logged in */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg relative transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                      <span className="font-semibold text-slate-800 text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-xs text-brand-600 hover:text-brand-700 font-semibold">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-400">No notifications yet</p>
                      ) : (
                        notifications.map((n) => (
                          <div key={n.id} className={`px-4 py-3 hover:bg-slate-50 transition ${!n.isRead ? 'bg-brand-50/50' : ''}`}>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                              {!n.isRead && <span className="w-1.5 h-1.5 bg-brand-500 rounded-full" />}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User area */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition"
                >
                  <div className="w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left">
                    <span className="text-xs font-semibold text-slate-900 block leading-tight">{user.name.split(' ')[0]}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${roleBadgeColors[user.role] || 'bg-slate-100 text-slate-600'}`}>
                      {roleLabel(user.role)}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                    {/* User info header */}
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-400 truncate">{user.email}</p>
                      <span className={`mt-1 inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${roleBadgeColors[user.role] || 'bg-slate-100 text-slate-600'}`}>
                        {roleLabel(user.role)}
                      </span>
                    </div>

                    {/* Demo mode toggle */}
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <button
                        onClick={() => setDemoMode(!demoMode)}
                        className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-brand-700 transition"
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          Demo Mode
                        </span>
                        {demoMode ? (
                          <ToggleRight className="w-5 h-5 text-brand-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-slate-400" />
                        )}
                      </button>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {demoMode ? 'Showing made-up sample data' : 'Showing live database data'}
                      </p>
                    </div>

                    <button
                      onClick={() => { logout(); navigate('/'); setShowUserMenu(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Show Demo Mode toggle even when logged out */}
                {demoModeAvailable && (
                  <button
                    onClick={() => setDemoMode(!demoMode)}
                    title={demoMode ? 'Exit Demo Mode' : 'Enter Demo Mode'}
                    className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition text-slate-600 border-slate-200 hover:border-brand-400 hover:text-brand-700"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    {demoMode ? 'Exit Demo' : 'Demo Mode'}
                    {demoMode ? (
                      <ToggleRight className="w-4 h-4 text-brand-600" />
                    ) : (
                      <ToggleLeft className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                )}
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm transition"
                >
                  <UserPlus className="w-4 h-4" />
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

// Helper nav link component
const NavLink = ({
  to,
  label,
  active,
  highlight,
}: {
  to: string;
  label: string;
  active: boolean;
  highlight?: boolean;
}) => (
  <Link
    to={to}
    className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
      active
        ? highlight
          ? 'text-brand-700 bg-brand-50 font-semibold'
          : 'text-brand-600 bg-brand-50'
        : highlight
        ? 'text-brand-600 hover:bg-brand-50'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`}
  >
    {label}
  </Link>
);
