import React, { useContext } from 'react';
import { SocketContext } from '../../context/SocketContext';
import { formatDistanceToNow } from 'date-fns';

const ChatList = ({ chats, selectedChat, onSelectChat }) => {
  const { onlineUsers } = useContext(SocketContext);

  const formatLastMsg = (msg) => {
    if (!msg) return '';
    if (msg.image) return 'sent an image 📷';
    return msg.content.length > 30 ? msg.content.slice(0, 30) + '...' : msg.content;
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b border-slate-100 dark:border-darkBg-border/50">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Messages</h2>
      </div>
      
      <div className="flex-1 divide-y divide-slate-100 dark:divide-darkBg-border/20">
        {chats.length === 0 ? (
          <div className="p-6 text-center text-slate-400 dark:text-darkBg-textMuted text-sm">
            No active conversations. Start chatting from user profiles!
          </div>
        ) : (
          chats.map((chat) => {
            const partner = chat.partner;
            const isOnline = onlineUsers.includes(partner._id.toString());
            const isSelected = selectedChat?.partner?._id === partner._id;
            const lastMsgTime = chat.lastMessage?.createdAt 
              ? formatDistanceToNow(new Date(chat.lastMessage.createdAt), { addSuffix: false })
              : '';

            return (
              <button
                key={partner._id}
                onClick={() => onSelectChat(chat)}
                className={`flex w-full items-center gap-3 p-4 text-left transition-all duration-200 border-l-4 ${
                  isSelected
                    ? 'bg-indigo-50/50 border-brand dark:bg-darkBg-card/50'
                    : 'border-transparent hover:bg-slate-50 dark:hover:bg-darkBg-card/30'
                }`}
              >
                {/* User Avatar with Online Dot Status */}
                <div className="relative shrink-0">
                  <img
                    src={partner.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                    alt={partner.fullName}
                    className="w-12 h-12 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                  />
                  {isOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-darkBg-card rounded-full" />
                  )}
                </div>

                {/* Name, Message Preview, and Badges */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate pr-2">
                      {partner.fullName}
                    </h3>
                    {lastMsgTime && (
                      <span className="text-[10px] text-slate-400 dark:text-darkBg-textMuted font-medium shrink-0">
                        {lastMsgTime}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center gap-2">
                    <p className={`text-xs truncate ${
                      chat.unreadCount > 0 
                        ? 'text-slate-900 dark:text-slate-100 font-extrabold' 
                        : 'text-slate-400 dark:text-darkBg-textMuted'
                    }`}>
                      {formatLastMsg(chat.lastMessage)}
                    </p>
                    
                    {chat.unreadCount > 0 && (
                      <span className="bg-brand text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 min-w-[16px] text-center">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatList;
