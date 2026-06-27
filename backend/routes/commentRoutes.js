const express = require('express');
const {
  createComment,
  deleteComment,
  getCommentsForPost,
  toggleLikeComment,
  replyToComment,
  deleteReply,
  reportComment
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/:postId', protect, createComment);
router.delete('/:id', protect, deleteComment);
router.get('/post/:postId', protect, getCommentsForPost);
router.post('/like/:id', protect, toggleLikeComment);
router.post('/reply/:commentId', protect, replyToComment);
router.delete('/reply/:commentId/:replyId', protect, deleteReply);
router.post('/report/:id', protect, reportComment);

module.exports = router;
