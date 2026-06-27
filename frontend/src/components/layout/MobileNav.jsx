import React, { useContext, useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import axios from '../../services/api';
import { FiHome, FiSearch, FiBell, FiMail, FiUser } from 'react-icons/fi';

const MobileNav = () => {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const location = useLocation();

  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!user) return;

    const fetchCounts = async () => {
      try {
        const resNotif = await axios.get('/api/notifications');
        setUnreadNotifications(resNotif.data.filter(n => !n.isRead).length);

        const resChats = await axios.get('/api/messages/chats/list');
        setUnreadMessages(resChats.data.reduce((acc, chat) => acc + chat.unreadCount, 0));
      } catch (error) {
        console.error(error);
      }
    };

    fetchCounts();
  }, [user, location.pathname]);

  useEffect(() => {
    if (!socket) return;

    const onMessage = () => {
      if (location.pathname === '/messages') return;
      setUnreadMessages(prev => prev + 1);
    };

    const onNotification = () => {
      if (location.pathname === '/notifications') return;
      setUnreadNotifications(prev => prev + 1);
    };

    socket.on('message_received', onMessage);
    socket.on('notification_received', onNotification);

    return () => {
      socket.off('message_received', onMessage);
      socket.off('notification_received', onNotification);
    };
  }, [socket, location.pathname]);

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

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass border-t border-slate-200 dark:border-darkBg-border py-2 px-3 flex justify-between items-center shadow-lg">
      {navItems.map((item) => (
        <NavLink
          key={item.name}
          to={item.path}
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center py-1 flex-1 text-2xl transition-colors duration-150 ${
              isActive 
                ? 'text-brand dark:text-brand-light' 
                : 'text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
            }`
          }
        >
          {item.icon}
          {item.badge > 0 && (
            <span className="absolute top-0 right-1/2 translate-x-4 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[16px] text-center">
              {item.badge}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileNav;
