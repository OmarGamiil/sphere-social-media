import React, { useContext, useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { ThemeContext } from '../../context/ThemeContext';
import { SocketContext } from '../../context/SocketContext';
import axios from '../../services/api';
import { 
  FiHome, 
  FiSearch, 
  FiBell, 
  FiMail, 
  FiUser, 
  FiShield, 
  FiLogOut, 
  FiSun, 
  FiMoon, 
  FiZap 
} from 'react-icons/fi';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const { darkMode, toggleTheme } = useContext(ThemeContext);
  const { socket } = useContext(SocketContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  // Fetch initial unread counts
  useEffect(() => {
    if (!user) return;

    const fetchUnreadCounts = async () => {
      try {
        // Fetch notifications
        const resNotif = await axios.get('/api/notifications');
        const unreadNotifCount = resNotif.data.filter(n => !n.isRead).length;
        setUnreadNotifications(unreadNotifCount);

        // Fetch inbox chat list
        const resChats = await axios.get('/api/messages/chats/list');
        const totalUnreadMsg = resChats.data.reduce((acc, chat) => acc + chat.unreadCount, 0);
        setUnreadMessages(totalUnreadMsg);
      } catch (error) {
        console.error('Failed to load unread counts:', error);
      }
    };

    fetchUnreadCounts();
  }, [user, location.pathname]); // Re-fetch on navigation changes to keep badges in sync

  // Listen to realtime socket events for notification/message increments
  useEffect(() => {
    if (!socket) return;

    const handleMessage = () => {
      // If we are already on messages page, don't increment badge
      if (location.pathname === '/messages') return;
      setUnreadMessages(prev => prev + 1);
    };

    const handleNotification = () => {
      if (location.pathname === '/notifications') return;
      setUnreadNotifications(prev => prev + 1);
    };

    socket.on('message_received', handleMessage);
    socket.on('notification_received', handleNotification);

    return () => {
      socket.off('message_received', handleMessage);
      socket.off('notification_received', handleNotification);
    };
  }, [socket, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const navItems = [
    { name: 'Home', path: '/', icon: <FiHome /> },
    { name: 'Search', path: '/search', icon: <FiSearch /> },
    {
      name: 'Notifications',
      path: '/notifications',
      icon: <FiBell />,
      badge: unreadNotifications
    },
    {
      name: 'Messages',
      path: '/messages',
      icon: <FiMail />,
      badge: unreadMessages
    },
    { 
      name: 'Profile', 
      path: `/profile/${user?.username}`, 
      icon: <FiUser /> 
    }
  ];

  // Insert Admin Panel if user is an Administrator
  if (user?.isAdmin) {
    navItems.push({ name: 'Admin Control', path: '/admin', icon: <FiShield /> });
  }

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 h-screen sticky top-0 border-r border-slate-200 dark:border-darkBg-border bg-white dark:bg-darkBg px-4 py-6 justify-between shrink-0">
      {/* Brand logo header */}
      <div className="space-y-8">
        <NavLink 
          to="/" 
          className="flex items-center gap-2 px-3 text-2xl font-bold tracking-tight text-brand dark:text-brand-light select-none hover:opacity-90 transition-opacity"
        >
          <FiZap className="fill-brand text-brand dark:text-brand-light animate-pulse" />
          <span className="bg-gradient-to-r from-brand to-rose-500 bg-clip-text text-transparent">Sphere</span>
        </NavLink>

        {/* Nav list links */}
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-4 px-4 py-3.5 rounded-xl text-base font-semibold transition-all duration-200 hover:bg-slate-100 dark:hover:bg-darkBg-card ${
                  isActive
                    ? 'bg-indigo-50/70 text-brand dark:bg-darkBg-card dark:text-brand-light border-l-4 border-brand'
                    : 'text-slate-600 dark:text-darkBg-textMuted hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
            >
              <span className="text-xl shrink-0">{item.icon}</span>
              <span className="flex-1 truncate">{item.name}</span>
              {item.badge > 0 && (
                <span className="bg-rose-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shrink-0 min-w-[20px] text-center animate-bounce">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer operations */}
      <div className="space-y-4">
        {/* Dark Mode Switcher */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-4 w-full px-4 py-3 rounded-xl text-base font-semibold text-slate-600 dark:text-darkBg-textMuted hover:bg-slate-100 dark:hover:bg-darkBg-card transition-colors duration-200"
        >
          <span className="text-xl">
            {darkMode ? <FiSun className="text-amber-400" /> : <FiMoon className="text-indigo-600" />}
          </span>
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {/* User Card & Logout option */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-darkBg-card border border-slate-100 dark:border-darkBg-border/40">
          <NavLink 
            to={`/profile/${user?.username}`} 
            className="flex items-center gap-3 min-w-0 flex-1 group"
          >
            <img
              src={user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
              alt={user?.fullName}
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-darkBg-border group-hover:scale-105 transition-transform"
            />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{user?.fullName}</p>
              <p className="text-xs text-slate-400 dark:text-darkBg-textMuted truncate">@{user?.username}</p>
            </div>
          </NavLink>

          <button
            onClick={handleLogout}
            title="Logout"
            className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all ml-1 shrink-0"
          >
            <FiLogOut className="text-lg" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
