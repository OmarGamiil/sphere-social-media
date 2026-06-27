const express = require('express');
const {
  createPost,
  deletePost,
  getPostById,
  getFeedPosts,
  toggleLikePost,
  toggleRepostPost,
  toggleSavePost,
  getUserPosts,
  getSavedPosts,
  searchPosts,
  getTrendingHashtags,
  reportPost
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router.route('/')
  .get(protect, getFeedPosts)
  .post(protect, upload.array('images', 10), createPost);

router.get('/saved', protect, getSavedPosts);
router.get('/search', protect, searchPosts);
router.get('/trending', protect, getTrendingHashtags);
router.get('/user/:username', protect, getUserPosts);

router.route('/:id')
  .get(protect, getPostById)
  .delete(protect, deletePost);

router.post('/like/:id', protect, toggleLikePost);
router.post('/repost/:id', protect, toggleRepostPost);
router.post('/save/:id', protect, toggleSavePost);
router.post('/report/:id', protect, reportPost);

module.exports = router;
