const express = require('express');
const {
  getNotifications,
  markNotificationAsRead,
  markAllAsRead,
  clearNotifications
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .get(protect, getNotifications)
  .delete(protect, clearNotifications);

router.put('/read-all', protect, markAllAsRead);
router.put('/:id', protect, markNotificationAsRead);

module.exports = router;
