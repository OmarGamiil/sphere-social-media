const express = require('express');
const {
  getAllUsers,
  getAllReports,
  toggleBlockUser,
  resolveReport,
  deletePostAdmin,
  deleteCommentAdmin
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Apply protect & adminOnly globally to all admin routes
router.use(protect);
router.use(adminOnly);

router.get('/users', getAllUsers);
router.get('/reports', getAllReports);
router.post('/block/:id', toggleBlockUser);
router.put('/reports/:id', resolveReport);
router.delete('/posts/:id', deletePostAdmin);
router.delete('/comments/:id', deleteCommentAdmin);

module.exports = router;
