import React, { useState, useEffect, useRef, useContext } from 'react';
import { SocketContext } from '../../context/SocketContext';
import { AuthContext } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import axios from '../../services/api';
import { 
  FiImage, 
  FiSend, 
  FiSmile, 
  FiChevronLeft, 
  FiCheck, 
  FiCheckSquare,
  FiX
} from 'react-icons/fi';
import { format } from 'date-fns';

const EMOJIS = ['😂', '❤️', '👍', '🔥', '😍', '👏', '🎉', '🙌', '😢', '😮', '✨', '🚀'];

const ChatBox = ({ selectedChat, onBack }) => {
  const { user: currentUser } = useContext(AuthContext);
  const { socket, onlineUsers } = useContext(SocketContext);
  const { addToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [partnerIsTyping, setPartnerIsTyping] = useState(false);
  const [uploading, setUploading] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const partner = selectedChat.partner;
  const isPartnerOnline = onlineUsers.includes(partner._id.toString());
  const chatRoomId = [currentUser._id, partner._id].sort().join('_');

  // 1. Fetch message history & join chat room
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data } = await axios.get(`/api/messages/${partner._id}`);
        setMessages(data);
        // Mark conversation as read on opening
        await axios.put(`/api/messages/read/${partner._id}`);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };

    fetchMessages();

    if (socket) {
      socket.emit('join_chat', chatRoomId);
    }

    // Reset local typing states
    setPartnerIsTyping(false);
    setIsTyping(false);
    setAttachedImage(null);
    setImagePreview('');

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [partner._id, socket, chatRoomId]);

  // 2. Setup socket listeners for incoming messages and typing signals
  useEffect(() => {
    if (!socket) return;

    const handleMessageReceived = (newMessage) => {
      // Check if message belongs to this active conversation
      const msgSenderId = newMessage.sender._id?.toString() || newMessage.sender.toString();
      if (msgSenderId === partner._id.toString()) {
        setMessages(prev => [...prev, newMessage]);
        // Auto mark as read in db since chat is open
        axios.put(`/api/messages/read/${partner._id}`).catch(console.error);
      }
    };

    const handleMessageSentSync = (newMessage) => {
      // Sync messages sent from other tabs
      const msgReceiverId = newMessage.receiver._id?.toString() || newMessage.receiver.toString();
      if (msgReceiverId === partner._id.toString()) {
        setMessages(prev => [...prev, newMessage]);
      }
    };

    const handleTyping = ({ chatRoomId: incomingRoomId, username }) => {
      if (incomingRoomId === chatRoomId) {
        setPartnerIsTyping(true);
      }
    };

    const handleStopTyping = ({ chatRoomId: incomingRoomId }) => {
      if (incomingRoomId === chatRoomId) {
        setPartnerIsTyping(false);
      }
    };

    socket.on('message_received', handleMessageReceived);
    socket.on('message_sent_sync', handleMessageSentSync);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);

    return () => {
      socket.off('message_received', handleMessageReceived);
      socket.off('message_sent_sync', handleMessageSentSync);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
    };
  }, [socket, partner._id, chatRoomId]);

  // 3. Scroll to bottom of message logs
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerIsTyping]);

  // 4. Input change & typing emit trigger
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (!socket) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { chatRoomId, username: currentUser.username });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('stop_typing', { chatRoomId });
    }, 2000);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAttachedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setAttachedImage(null);
    setImagePreview('');
  };

  const handleEmojiClick = (emoji) => {
    setInputText(prev => prev + emoji);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() && !attachedImage) return;

    const formData = new FormData();
    if (inputText.trim()) formData.append('content', inputText);
    if (attachedImage) formData.append('image', attachedImage);

    setUploading(true);
    try {
      if (socket) {
        socket.emit('stop_typing', { chatRoomId });
        setIsTyping(false);
      }

      const { data } = await axios.post(`/api/messages/${partner._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Clear input states
      setInputText('');
      setAttachedImage(null);
      setImagePreview('');

      // Add to list and notify socket relay
      setMessages(prev => [...prev, data]);
      
      if (socket) {
        socket.emit('new_message', data);
      }
    } catch (error) {
      addToast('Message failed to send', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-darkBg/30">
      
      {/* Chat header */}
      <div className="flex items-center justify-between px-4 py-3.5 bg-white dark:bg-darkBg-card border-b border-slate-100 dark:border-darkBg-border/50 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack} 
            className="md:hidden text-slate-500 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-darkBg/50 transition-colors"
          >
            <FiChevronLeft className="text-xl" />
          </button>
          
          <div className="relative">
            <img
              src={partner.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
              alt={partner.fullName}
              className="w-10 h-10 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
            />
            {isPartnerOnline && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-darkBg-card rounded-full" />
            )}
          </div>
          
          <div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{partner.fullName}</h3>
            <p className="text-[10px] text-slate-400 dark:text-darkBg-textMuted font-medium">
              {isPartnerOnline ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>
      </div>

      {/* Message history logs feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-darkBg-card/80 text-brand dark:text-brand-light flex items-center justify-center text-xl font-bold">💬</div>
            <h4 className="font-bold text-sm text-slate-700 dark:text-slate-200">Say Hello!</h4>
            <p className="text-xs text-slate-400 dark:text-darkBg-textMuted max-w-xs">Start messaging with @{partner.username}. Attach images or send emojis!</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender._id ? msg.sender._id.toString() === currentUser._id.toString() : msg.sender.toString() === currentUser._id.toString();
            const msgTime = msg.createdAt ? format(new Date(msg.createdAt), 'p') : '';

            return (
              <div 
                key={msg._id || idx}
                className={`flex gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <img
                    src={partner.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                    alt={partner.fullName}
                    className="w-7 h-7 rounded-full object-cover self-end mb-1 border border-slate-100 dark:border-darkBg-border"
                  />
                )}
                
                <div className="max-w-[70%] space-y-1">
                  {/* Bubble content */}
                  <div className={`p-3.5 rounded-2xl border text-sm shadow-sm ${
                    isMe 
                      ? 'bg-brand border-brand text-white rounded-br-none' 
                      : 'bg-white border-slate-200 dark:bg-darkBg-card dark:border-darkBg-border text-slate-800 dark:text-slate-100 rounded-bl-none'
                  }`}>
                    {msg.image && (
                      <img 
                        src={msg.image} 
                        alt="Shared attachment" 
                        className="rounded-lg mb-1.5 max-w-full h-auto border border-black/10 dark:border-white/10"
                      />
                    )}
                    {msg.content && <p className="break-all whitespace-pre-wrap">{msg.content}</p>}
                  </div>
                  
                  {/* Bubble timestamp & seen status indicator */}
                  <div className={`flex items-center gap-1 text-[9px] text-slate-400 dark:text-darkBg-textMuted font-medium ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <span>{msgTime}</span>
                    {isMe && (
                      <span className="text-[11px] font-bold">
                        {msg.isRead ? (
                          <FiCheckSquare className="text-brand dark:text-brand-light" title="Seen" />
                        ) : (
                          <FiCheck className="text-slate-300" title="Sent" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Real-time Partner Typing status alert */}
        {partnerIsTyping && (
          <div className="flex gap-2.5 justify-start">
            <img
              src={partner.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
              alt={partner.fullName}
              className="w-7 h-7 rounded-full object-cover self-end mb-1 border border-slate-100 dark:border-darkBg-border"
            />
            <div className="bg-slate-200 dark:bg-darkBg-card text-slate-500 px-3.5 py-2.5 rounded-2xl rounded-bl-none text-xs flex gap-1 items-center shrink-0">
              <span className="font-semibold">{partner.fullName} is typing</span>
              <span className="flex gap-0.5 mt-1 shrink-0">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75" />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150" />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200" />
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Attached image preview banner banner */}
      {imagePreview && (
        <div className="px-4 py-2 border-t border-slate-200 bg-slate-100 dark:bg-darkBg-card dark:border-darkBg-border flex justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <img 
              src={imagePreview} 
              alt="Attachment preview" 
              className="w-12 h-12 object-cover rounded-lg border border-slate-300 dark:border-darkBg-border"
            />
            <span className="text-xs text-slate-500 truncate max-w-xs">{attachedImage?.name}</span>
          </div>
          <button 
            onClick={handleRemoveImage}
            className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-darkBg transition-colors"
          >
            <FiX className="text-lg" />
          </button>
        </div>
      )}

      {/* Message input drawer */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white dark:bg-darkBg-card border-t border-slate-100 dark:border-darkBg-border/50 shrink-0 space-y-2">
        {/* Emojis selection row */}
        <div className="flex gap-1.5 overflow-x-auto pb-1.5 border-b border-slate-50 dark:border-darkBg-border/20">
          <FiSmile className="text-slate-400 self-center text-base shrink-0 mr-1" />
          {EMOJIS.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleEmojiClick(emoji)}
              className="text-lg hover:scale-125 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* File picker */}
          <label className="text-slate-400 hover:text-brand cursor-pointer p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-darkBg/60 transition-colors shrink-0">
            <FiImage className="text-xl" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelect}
            />
          </label>

          <input
            type="text"
            placeholder="Type a message..."
            value={inputText}
            onChange={handleInputChange}
            className="flex-1 bg-slate-100 dark:bg-darkBg border border-transparent focus:border-slate-200 dark:focus:border-darkBg-border px-4 py-2.5 rounded-xl text-sm focus:outline-none text-slate-800 dark:text-slate-100"
          />

          <button
            type="submit"
            disabled={(!inputText.trim() && !attachedImage) || uploading}
            className="bg-brand hover:bg-brand-dark text-white p-2.5 rounded-xl disabled:opacity-40 transition-colors shrink-0 text-xl"
          >
            <FiSend />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatBox;
