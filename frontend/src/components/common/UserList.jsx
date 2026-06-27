import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import axios from '../../services/api';

const UserList = ({ users: initialUsers, onFollowChange }) => {
  const { user: currentUser, updateUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const { addToast } = useToast();
  
  const [users, setUsers] = useState(initialUsers);

  // Sync state if props change
  React.useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const handleFollowToggle = async (targetUser) => {
    const isFollowing = currentUser.following.includes(targetUser._id);
    
    // Optimistic Update
    let updatedFollowing;
    if (isFollowing) {
      updatedFollowing = currentUser.following.filter(id => id !== targetUser._id);
    } else {
      updatedFollowing = [...currentUser.following, targetUser._id];
    }
    updateUser({ ...currentUser, following: updatedFollowing });

    try {
      const { data } = await axios.post(`/api/users/follow/${targetUser._id}`);
      
      // Sync list state
      if (onFollowChange) {
        onFollowChange(targetUser._id, !isFollowing);
      }

      // Socket setup notification push
      if (socket && !isFollowing) {
        socket.emit('new_notification', {
          sender: currentUser._id,
          receiver: targetUser._id,
          type: 'follow',
          post: null
        });
      }

      addToast(
        isFollowing ? `Unfollowed @${targetUser.username}` : `Followed @${targetUser.username}`, 
        'success'
      );
    } catch (err) {
      // Revert Optimistic Update
      updateUser({ ...currentUser });
      addToast('Error toggling follow status', 'error');
    }
  };

  return (
    <div className="space-y-3">
      {users.map((user) => {
        const isFollowing = currentUser?.following?.includes(user._id);
        const isSelf = currentUser?._id === user._id;

        return (
          <div 
            key={user._id} 
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-darkBg-border bg-white dark:bg-darkBg-card shadow-sm hover:shadow transition-shadow"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Link to={`/profile/${user.username}`}>
                <img
                  src={user.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                  alt={user.fullName}
                  className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-darkBg-border"
                />
              </Link>
              <div className="min-w-0">
                <Link 
                  to={`/profile/${user.username}`} 
                  className="font-bold text-slate-800 dark:text-slate-100 hover:text-brand dark:hover:text-brand-light transition-colors text-sm truncate block"
                >
                  {user.fullName}
                </Link>
                <p className="text-xs text-slate-400 dark:text-darkBg-textMuted truncate">@{user.username}</p>
                {user.bio && (
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-1 line-clamp-1 break-all">{user.bio}</p>
                )}
              </div>
            </div>

            {!isSelf && currentUser && (
              <button
                onClick={() => handleFollowToggle(user)}
                className={`text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm ${
                  isFollowing
                    ? 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-darkBg dark:text-slate-300 dark:border-darkBg-border hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/20'
                    : 'bg-brand hover:bg-brand-dark text-white'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default UserList;
