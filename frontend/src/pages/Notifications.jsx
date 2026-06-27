import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import axios from '../services/api';
import { 
  FiHeart, 
  FiMessageCircle, 
  FiUserPlus, 
  FiRepeat, 
  FiMail, 
  FiTrash2, 
  FiCheckSquare,
  FiCornerDownRight
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';

const Notifications = () => {
  const { socket } = useContext(SocketContext);
  const { addToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const { data } = await axios.get('/api/notifications');
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Listen to realtime alerts
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notif) => {
      setNotifications(prev => [notif, ...prev]);
    };

    socket.on('notification_received', handleNewNotification);

    return () => {
      socket.off('notification_received', handleNewNotification);
    };
  }, [socket]);

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`/api/notifications/${id}`);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, isRead: true } : n)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.put('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      addToast('All notifications marked as read', 'success');
    } catch (err) {
      addToast('Failed to mark all as read', 'error');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all notifications permanently?')) return;
    try {
      await axios.delete('/api/notifications');
      setNotifications([]);
      addToast('Notifications cleared', 'success');
    } catch (err) {
      addToast('Failed to clear notifications', 'error');
    }
  };

  const getNotifDetails = (n) => {
    switch (n.type) {
      case 'like':
        return {
          icon: <FiHeart className="text-rose-500 fill-rose-500" />,
          text: 'liked your post.',
          link: n.post ? `/profile/${n.receiver.username}` : '#'
        };
      case 'comment':
        return {
          icon: <FiMessageCircle className="text-indigo-500 fill-indigo-500/20" />,
          text: 'commented on your post.',
          link: n.post ? `/profile/${n.receiver.username}` : '#'
        };
      case 'reply':
        return {
          icon: <FiCornerDownRight className="text-purple-500" />,
          text: 'replied to your comment.',
          link: n.post ? `/profile/${n.receiver.username}` : '#'
        };
      case 'follow':
        return {
          icon: <FiUserPlus className="text-emerald-500" />,
          text: 'started following you.',
          link: `/profile/${n.sender.username}`
        };
      case 'repost':
        return {
          icon: <FiRepeat className="text-cyan-500" />,
          text: 'reposted your status.',
          link: n.post ? `/profile/${n.receiver.username}` : '#'
        };
      case 'message':
        return {
          icon: <FiMail className="text-brand" />,
          text: 'sent you a message.',
          link: `/messages?userId=${n.sender._id}`
        };
      default:
        return { icon: null, text: 'interacted with you.', link: '#' };
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto pb-20 md:pb-6">
      
      {/* Sticky notifications header */}
      <header className="sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-darkBg-border/40 px-5 py-4 flex justify-between items-center">
        <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Notifications</h1>
        {notifications.length > 0 && (
          <div className="flex gap-2">
            <button 
              onClick={handleMarkAllRead}
              className="text-slate-500 hover:text-brand dark:text-darkBg-textMuted dark:hover:text-brand-light p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-darkBg-card text-sm font-semibold flex items-center gap-1 transition-all"
              title="Mark all as read"
            >
              <FiCheckSquare />
              <span className="hidden sm:inline">Mark read</span>
            </button>
            <button 
              onClick={handleClearAll}
              className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-sm font-semibold flex items-center gap-1 transition-all"
              title="Clear all"
            >
              <FiTrash2 />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        )}
      </header>

      <div className="p-5">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center p-12 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
            <p className="text-slate-400 text-sm">You have no notifications yet. Get active to start conversations!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const details = getNotifDetails(n);
              
              return (
                <div 
                  key={n._id}
                  onClick={() => !n.isRead && handleMarkAsRead(n._id)}
                  className={`flex gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer ${
                    n.isRead 
                      ? 'bg-white border-slate-200/80 dark:bg-darkBg-card dark:border-darkBg-border/50 opacity-80' 
                      : 'bg-indigo-50/40 border-indigo-200/50 dark:bg-darkBg-card/75 dark:border-indigo-900/30 shadow-sm font-semibold'
                  }`}
                >
                  {/* Event Type Icon */}
                  <span className="text-2xl mt-1.5 shrink-0 select-none">
                    {details.icon}
                  </span>

                  {/* Notification Content details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-2 items-center">
                      <Link to={`/profile/${n.sender.username}`} className="shrink-0">
                        <img
                          src={n.sender.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                          alt={n.sender.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                        />
                      </Link>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          <Link to={`/profile/${n.sender.username}`} className="font-bold hover:underline">
                            {n.sender.fullName}
                          </Link>{' '}
                          <span className="text-slate-500 dark:text-darkBg-textMuted">{details.text}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-darkBg-textMuted mt-0.5">
                          {formatDistanceToNow(new Date(n.createdAt))} ago
                        </p>
                      </div>
                    </div>

                    {/* Short preview of post snippet if referencing a post */}
                    {n.post && n.post.content && (
                      <Link to={details.link}>
                        <blockquote className="mt-2.5 px-3.5 py-2 rounded-xl bg-slate-50 border-l-4 border-slate-200 dark:bg-darkBg dark:border-darkBg-border text-xs text-slate-500 dark:text-darkBg-textMuted line-clamp-1 break-all">
                          "{n.post.content}"
                        </blockquote>
                      </Link>
                    )}
                  </div>
                  
                  {/* Unread circle badge */}
                  {!n.isRead && (
                    <span className="w-2.5 h-2.5 bg-brand rounded-full mt-2 shrink-0 animate-pulse" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

export default Notifications;
