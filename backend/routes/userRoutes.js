const express = require('express');
const {
  getUserProfile,
  updateUserProfile,
  followUnfollowUser,
  searchUsers,
  suggestUsers
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router.get('/suggested', protect, suggestUsers);
router.get('/search', protect, searchUsers);
router.get('/profile/:username', protect, getUserProfile);
router.put(
  '/profile',
  protect,
  upload.fields([
    { name: 'profilePic', maxCount: 1 },
    { name: 'coverPhoto', maxCount: 1 }
  ]),
  updateUserProfile
);
router.post('/follow/:id', protect, followUnfollowUser);

module.exports = router;
