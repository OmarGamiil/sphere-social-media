const Message = require('../models/Message');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { uploadToCloudinary } = require('../config/cloudinary');

// @desc    Send a message (text and/or image)
// @route   POST /api/messages/:receiverId
// @access  Private
const sendMessage = async (req, res) => {
  try {
    const { content } = req.body;
    const { receiverId } = req.params;
    const senderId = req.user._id;

    let imageUrl = '';
    if (req.file) {
      imageUrl = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
    }

    if (!content && !imageUrl) {
      return res.status(400).json({ message: 'Cannot send an empty message' });
    }

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      content: content || '',
      image: imageUrl
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username fullName profilePic')
      .populate('receiver', 'username fullName profilePic');

    // Create Notification (type: 'message') - usually we don't spam persistent notifications 
    // for every chat message, but let's build it to meet the "Message Notifications" requirements
    await Notification.create({
      sender: senderId,
      receiver: receiverId,
      type: 'message',
      post: null
    });

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages between two users
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: targetUserId },
        { sender: targetUserId, receiver: currentUserId }
      ]
    })
    .sort({ createdAt: 1 })
    .populate('sender', 'username fullName profilePic')
    .populate('receiver', 'username fullName profilePic');

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark a conversation as read
// @route   PUT /api/messages/read/:userId
// @access  Private
const markConversationAsRead = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    await Message.updateMany(
      { sender: targetUserId, receiver: currentUserId, isRead: false },
      { isRead: true }
    );

    res.status(200).json({ message: 'Conversation marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get active chats (inbox list)
// @route   GET /api/messages/chats/list
// @access  Private
const getChatList = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find all messages sent/received by this user
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }]
    })
    .sort({ createdAt: -1 })
    .populate('sender', 'username fullName profilePic')
    .populate('receiver', 'username fullName profilePic');

    const chatPartners = {};
    messages.forEach(msg => {
      const partner = msg.sender._id.toString() === userId.toString() ? msg.receiver : msg.sender;
      if (!partner) return;
      const partnerId = partner._id.toString();

      if (!chatPartners[partnerId]) {
        chatPartners[partnerId] = {
          partner: {
            _id: partner._id,
            username: partner.username,
            fullName: partner.fullName,
            profilePic: partner.profilePic
          },
          lastMessage: msg,
          unreadCount: 0
        };
      }
    });

    // Populate unread counters
    const partnersArray = Object.values(chatPartners);
    for (const chat of partnersArray) {
      const unreadCount = await Message.countDocuments({
        sender: chat.partner._id,
        receiver: userId,
        isRead: false
      });
      chat.unreadCount = unreadCount;
    }

    // Sort by last message date desc
    partnersArray.sort((a, b) => b.lastMessage.createdAt - a.lastMessage.createdAt);

    res.status(200).json(partnersArray);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  sendMessage,
  getMessages,
  markConversationAsRead,
  getChatList
};
