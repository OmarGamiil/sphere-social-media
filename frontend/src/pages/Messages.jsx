import React, { useState, useEffect, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { AuthContext } from '../context/AuthContext';
import axios from '../services/api';
import ChatList from '../components/chat/ChatList';
import ChatBox from '../components/chat/ChatBox';

const Messages = () => {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const location = useLocation();

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Fetch conversations conversations
  const fetchChats = async (selectPartnerId = null) => {
    try {
      const { data } = await axios.get('/api/messages/chats/list');
      setChats(data);
      
      // If we navigation query redirected here (e.g. clicking Message from profile page)
      if (selectPartnerId) {
        const foundChat = data.find(c => c.partner._id.toString() === selectPartnerId.toString());
        if (foundChat) {
          setSelectedChat(foundChat);
        } else {
          // If no previous message history existed, fetch user details to generate a stub chat
          const resUser = await axios.get(`/api/users/profile/${selectPartnerId}`);
          const newChatStub = {
            partner: {
              _id: resUser.data._id,
              username: resUser.data.username,
              fullName: resUser.data.fullName,
              profilePic: resUser.data.profilePic
            },
            lastMessage: null,
            unreadCount: 0
          };
          setSelectedChat(newChatStub);
          setChats(prev => [newChatStub, ...prev]);
        }
      }
    } catch (err) {
      console.error('Error fetching chats inbox:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check if redirect query search has user details
    const searchParams = new URLSearchParams(location.search);
    const userIdQuery = searchParams.get('userId') || searchParams.get('user');
    fetchChats(userIdQuery);
  }, [location.search]);

  // 2. Realtime Chat List Updates
  useEffect(() => {
    if (!socket) return;

    const handleIncomingMessage = (message) => {
      const { sender, content, image, createdAt } = message;
      const senderId = sender._id ? sender._id.toString() : sender.toString();

      setChats((prevChats) => {
        const chatExists = prevChats.some(c => c.partner._id.toString() === senderId);
        
        let updatedChats;
        if (chatExists) {
          updatedChats = prevChats.map((chat) => {
            if (chat.partner._id.toString() === senderId) {
              const isCurrentlySelected = selectedChat?.partner?._id === senderId;
              return {
                ...chat,
                lastMessage: { content, image, createdAt },
                unreadCount: isCurrentlySelected ? 0 : chat.unreadCount + 1
              };
            }
            return chat;
          });
        } else {
          // New conversation stub
          const newChat = {
            partner: sender,
            lastMessage: message,
            unreadCount: selectedChat?.partner?._id === senderId ? 0 : 1
          };
          updatedChats = [newChat, ...prevChats];
        }

        // Re-sort so newest messages are on top
        return [...updatedChats].sort((a, b) => {
          const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt) : 0;
          const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt) : 0;
          return timeB - timeA;
        });
      });
    };

    const handleSyncOutgoingMessage = (message) => {
      // Sync messages sent from other tabs
      const receiverId = message.receiver._id ? message.receiver.toString() : message.receiver.toString();

      setChats((prevChats) => {
        const updatedChats = prevChats.map((chat) => {
          if (chat.partner._id.toString() === receiverId) {
            return {
              ...chat,
              lastMessage: message,
              unreadCount: 0
            };
          }
          return chat;
        });

        return [...updatedChats].sort((a, b) => {
          const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt) : 0;
          const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt) : 0;
          return timeB - timeA;
        });
      });
    };

    socket.on('message_received', handleIncomingMessage);
    socket.on('message_sent_sync', handleSyncOutgoingMessage);

    return () => {
      socket.off('message_received', handleIncomingMessage);
      socket.off('message_sent_sync', handleSyncOutgoingMessage);
    };
  }, [socket, selectedChat]);

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    // Mark as read locally in chat list representation
    setChats(prev => 
      prev.map(c => c.partner._id === chat.partner._id ? { ...c, unreadCount: 0 } : c)
    );
  };

  return (
    <div className="flex-1 flex bg-white dark:bg-darkBg overflow-hidden h-[calc(100vh-56px)] md:h-screen">
      
      {/* Chats column - Left side */}
      <div className={`w-full md:w-80 lg:w-96 border-r border-slate-200 dark:border-darkBg-border/40 shrink-0 h-full flex flex-col ${
        selectedChat ? 'hidden md:flex' : 'flex'
      }`}>
        {loading ? (
          <div className="flex-1 flex justify-center items-center">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ChatList
            chats={chats}
            selectedChat={selectedChat}
            onSelectChat={handleSelectChat}
          />
        )}
      </div>

      {/* Active Conversation details column - Right side */}
      <div className={`flex-1 h-full flex flex-col ${
        selectedChat ? 'flex' : 'hidden md:flex'
      }`}>
        {selectedChat ? (
          <ChatBox
            selectedChat={selectedChat}
            onBack={() => setSelectedChat(null)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 dark:bg-darkBg/10">
            <div className="w-20 h-20 bg-indigo-50 dark:bg-darkBg-card rounded-3xl text-brand text-4xl flex items-center justify-center shadow-inner mb-4">💬</div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Select a Chat</h3>
            <p className="text-sm text-slate-400 dark:text-darkBg-textMuted max-w-sm mt-2">
              Choose an active thread from your inbox details, or search for followers in their profiles to start direct messaging.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};

export default Messages;
