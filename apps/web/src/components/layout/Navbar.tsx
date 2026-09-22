import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/auth-context';
import { 
  HeartHandshake, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  CheckCircle2, 
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ChevronDown
} from 'lucide-react';
import axios from 'axios';

export const Navbar: React.FC = () => {
  const { user, logout, quickLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/notifications');
      setNotifications(res.data);
      setUnreadCount(res.data.filter((n: any) => !n.isRead).length);
    } catch {
      // Fallback mock notifications for demo
      const mockNotifs = [
        {
          id: '1',
          title: 'Emergency Rescue Alert',
          message: 'Pasta Trays (80 meals) expires in < 3 hrs! Prioritize allocation.',
          type: 'URGENT_RESCUE',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          title: 'Donation Accepted',
          message: 'Donation from Green Garden Bistro was accepted into NGO inventory.',
          type: 'DONATION_ACCEPTED',
          isRead: false,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        }
      ];
      setNotifications(mockNotifs);
      setUnreadCount(2);
    }
  };

  const markAllRead = async () => {
    try {
      await axios.post('http://localhost:3000/api/notifications/read-all');
    } catch {}
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleQuickSwitch = async (role: string) => {
    await quickLogin(role);
    switch (role) {
      case 'DONOR':
        navigate('/donor');
        break;
      case 'CENTRAL_NGO':
        navigate('/ngo');
        break;
      case 'REGISTERED_ORGANISATION':
        navigate('/organisation');
        break;
      case 'VOLUNTEER':
        navigate('/volunteer');
        break;
      case 'PUBLIC_USER':
        navigate('/marketplace');
        break;
      case 'PLATFORM_ADMIN':
        navigate('/admin');
        break;
      default:
        navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Quick Demo Role Switcher Bar */}
      <div className="bg-slate-900 text-white px-4 py-1.5 text-xs flex flex-wrap items-center justify-between border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <span className="flex items-center text-amber-400 font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 mr-1 animate-pulse" />
            1-Click Demo Switcher:
          </span>
          <span className="text-slate-400 hidden sm:inline">Test any stakeholder role instantly:</span>
        </div>
        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
          <button
            onClick={() => handleQuickSwitch('DONOR')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'DONOR' ? 'bg-brand-500 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            👨‍🍳 Donor
          </button>
          <button
            onClick={() => handleQuickSwitch('CENTRAL_NGO')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'CENTRAL_NGO' ? 'bg-brand-500 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            🏢 Central NGO Hub
          </button>
          <button
            onClick={() => handleQuickSwitch('REGISTERED_ORGANISATION')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'REGISTERED_ORGANISATION' ? 'bg-brand-500 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            🏠 Registered Org
          </button>
          <button
            onClick={() => handleQuickSwitch('VOLUNTEER')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'VOLUNTEER' ? 'bg-brand-500 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            🚚 Volunteer
          </button>
          <button
            onClick={() => handleQuickSwitch('PUBLIC_USER')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'PUBLIC_USER' ? 'bg-brand-500 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            🛍️ Public User
          </button>
          <button
            onClick={() => handleQuickSwitch('PLATFORM_ADMIN')}
            className={`px-2.5 py-0.5 rounded transition ${user?.role === 'PLATFORM_ADMIN' ? 'bg-purple-600 text-white font-medium shadow-xs' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            🛡️ Admin
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Platform Title */}
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition transform">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div>
                <span className="font-bold text-xl text-slate-900 tracking-tight flex items-center">
                  Share<span className="text-brand-600">Plate</span>
                </span>
                <span className="block text-[10px] uppercase font-semibold text-slate-500 tracking-wider">
                  Food Rescue Network
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Links based on role */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <Link 
              to="/" 
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${location.pathname === '/' ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              How It Works
            </Link>
            <Link 
              to="/marketplace" 
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${location.pathname.startsWith('/marketplace') ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Surplus Marketplace
            </Link>
            <Link 
              to="/impact" 
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${location.pathname === '/impact' ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Impact & Traceability
            </Link>

            {user?.role === 'DONOR' && (
              <Link 
                to="/donor" 
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${location.pathname.startsWith('/donor') ? 'text-brand-700 bg-brand-100' : 'text-brand-600 hover:bg-brand-50'}`}
              >
                Donor Dashboard
              </Link>
            )}

            {user?.role === 'CENTRAL_NGO' && (
              <Link 
                to="/ngo" 
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${location.pathname.startsWith('/ngo') ? 'text-emerald-800 bg-emerald-100' : 'text-emerald-700 hover:bg-emerald-50'}`}
              >
                NGO Control Hub
              </Link>
            )}

            {user?.role === 'REGISTERED_ORGANISATION' && (
              <Link 
                to="/organisation" 
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${location.pathname.startsWith('/organisation') ? 'text-blue-800 bg-blue-100' : 'text-blue-700 hover:bg-blue-50'}`}
              >
                Organisation Hub
              </Link>
            )}

            {user?.role === 'VOLUNTEER' && (
              <Link 
                to="/volunteer" 
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${location.pathname.startsWith('/volunteer') ? 'text-amber-800 bg-amber-100' : 'text-amber-700 hover:bg-amber-50'}`}
              >
                Volunteer Portal
              </Link>
            )}

            {user?.role === 'PLATFORM_ADMIN' && (
              <Link 
                to="/admin" 
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${location.pathname.startsWith('/admin') ? 'text-purple-800 bg-purple-100' : 'text-purple-700 hover:bg-purple-50'}`}
              >
                Admin Control
              </Link>
            )}
          </nav>

          {/* User Controls & Notifications */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full relative transition"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-slate-800 text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllRead}
                        className="text-xs text-brand-600 hover:text-brand-700 font-medium"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-400">No new notifications</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`px-4 py-3 hover:bg-slate-50 transition ${!n.isRead ? 'bg-brand-50/40' : ''}`}>
                          <div className="flex items-start justify-between">
                            <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                            <span className="text-[10px] text-slate-400">Now</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile or Login */}
            {user ? (
              <div className="flex items-center space-x-2">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-semibold text-slate-900 leading-tight">{user.name}</div>
                  <div className="text-[10px] uppercase font-bold text-brand-600">
                    {user.role.replace('_', ' ')}
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Sign out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm transition"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

