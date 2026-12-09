import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CheckSquare,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { formatRelativeTime, getInitials } from '../utils/formatters';

const WorkspaceLayout = ({ children, searchValue, onSearchChange }) => {
  const { user, logout } = useAuth();
  const {
    connected,
    notifications,
    unreadCount,
    markAsRead,
    toast,
    dismissToast,
  } = useSocket();

  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue || '');

  const navItems = [
    { to: '/dashboard', label: 'Tasks', icon: LayoutDashboard },
    { to: '/tasks', label: 'Task List', icon: CheckSquare },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/chat', label: 'Messages', icon: MessageSquare },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/settings', label: 'Settings', icon: Settings },
    ...(user?.role === 'ADMIN'
      ? [{ to: '/admin', label: 'Admin', icon: Shield }]
      : []),
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(localSearch);
    } else {
      navigate(`/tasks?search=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col">
      {/* SystemBanner */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 py-1.5 flex items-center justify-between text-xs text-slate-500">
        <span>
          <strong className="text-[#203E63]">SystemBanner:</strong> PulseWorks AI |{' '}
          {import.meta.env.MODE || 'development'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {connected ? 'Live sync active' : 'Connecting...'}
        </span>
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#203E63] text-white flex items-center justify-center font-bold text-sm">
              PW
            </div>
            <span className="text-lg font-bold tracking-tight text-[#203E63]">
              PulseWorks
            </span>
          </Link>
        </div>

        {/* Center Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={onSearchChange ? searchValue ?? localSearch : localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                if (onSearchChange) onSearchChange(e.target.value);
              }}
              placeholder="Search tasks by title..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#203E63] focus:outline-none focus:ring-2 focus:ring-[#203E63]/15 transition"
            />
          </div>
        </form>

        {/* Right Controls: Notifications, Chat, User Avatar */}
        <div className="flex items-center gap-2 sm:gap-3 relative">
          <Link
            to="/chat"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition"
            title="Messages"
          >
            <MessageSquare className="h-5 w-5" />
          </Link>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center px-1">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white border border-slate-200 shadow-lg z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    Notifications
                  </span>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[#203E63] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <button
                        key={n._id}
                        type="button"
                        onClick={() => {
                          if (!n.isRead) markAsRead(n._id);
                          setNotifOpen(false);
                          if (n.task?._id) navigate(`/tasks/${n.task._id}`);
                          else navigate('/notifications');
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition cursor-pointer ${
                          !n.isRead ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 hover:bg-slate-100 transition cursor-pointer"
            >
              <div className="h-8 w-8 rounded-full bg-[#203E63] text-white text-xs font-semibold flex items-center justify-center">
                {getInitials(user?.name)}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-800 leading-tight">
                  {user?.name}
                </p>
                <p className="text-[10px] text-slate-500 leading-tight">
                  {user?.role}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden md:block" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-40">
                <Link
                  to="/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <User className="h-3.5 w-3.5" /> Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Settings className="h-3.5 w-3.5" /> Settings
                </Link>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body with Sidebar + Content */}
      <div className="flex-1 flex relative">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-60 bg-white border-r border-slate-200 flex flex-col justify-between p-4 transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <nav className="space-y-1 mt-2 lg:mt-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#203E63] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="rounded-full bg-red-600 text-white text-[10px] font-bold px-2 py-0.5">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Live Socket Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-[#203E63] text-white shadow-lg p-4 flex items-start gap-3">
          <Bell className="h-5 w-5 shrink-0 mt-0.5 text-blue-200" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold">{toast.title}</p>
            <p className="text-xs text-blue-100 mt-0.5">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="text-blue-200 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspaceLayout;

