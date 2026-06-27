const express = require('express');
const {
  sendMessage,
  getMessages,
  markConversationAsRead,
  getChatList
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router.get('/chats/list', protect, getChatList);
router.post('/:receiverId', protect, upload.single('image'), sendMessage);
router.get('/:userId', protect, getMessages);
router.put('/read/:userId', protect, markConversationAsRead);

module.exports = router;
