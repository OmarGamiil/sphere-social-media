// Keep track of connected users: userId -> socketId
const onlineUsers = new Map();

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket Connected: ${socket.id}`);

    // Register user details and map socket
    socket.on('setup', (userData) => {
      if (userData && userData._id) {
        socket.join(userData._id); // Join private room
        onlineUsers.set(userData._id.toString(), socket.id);
        console.log(`User registered: ${userData.username} (${userData._id})`);

        // Broadcast list of online users to everyone
        io.emit('online_users', Array.from(onlineUsers.keys()));
      }
    });

    // Join a direct message room
    socket.on('join_chat', (chatRoomId) => {
      socket.join(chatRoomId);
      console.log(`Socket ${socket.id} joined room: ${chatRoomId}`);
    });

    // Typing Indicators
    socket.on('typing', ({ chatRoomId, username }) => {
      socket.in(chatRoomId).emit('typing', { chatRoomId, username });
    });

    socket.on('stop_typing', ({ chatRoomId }) => {
      socket.in(chatRoomId).emit('stop_typing', { chatRoomId });
    });

    // Send Message Relay
    socket.on('new_message', (message) => {
      const { receiver, sender } = message;
      if (!receiver) return;

      const receiverId = typeof receiver === 'object' ? receiver._id.toString() : receiver.toString();
      const senderId = typeof sender === 'object' ? sender._id.toString() : sender.toString();

      // Emit to receiver's private room
      socket.in(receiverId).emit('message_received', message);
      // Emit to sender's private room (in case they have multiple tabs)
      socket.in(senderId).emit('message_sent_sync', message);
    });

    // Instant Likes Synchronization
    socket.on('like_post', ({ postId, likes, userId }) => {
      socket.broadcast.emit('post_liked_sync', { postId, likes, userId });
    });

    // Instant Comment Synchronization
    socket.on('comment_post', ({ postId, commentsCount, comment }) => {
      socket.broadcast.emit('post_commented_sync', { postId, commentsCount, comment });
    });

    // Realtime Notifications Dispatch
    socket.on('new_notification', (notification) => {
      const receiverId = notification.receiver.toString();
      socket.in(receiverId).emit('notification_received', notification);
    });

    // Disconnect Action
    socket.on('disconnect', () => {
      console.log(`Socket Disconnected: ${socket.id}`);
      
      // Find and remove disconnected user
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          console.log(`User ${userId} went offline.`);
          break;
        }
      }

      // Broadcast updated online users
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });
};

module.exports = socketHandler;
