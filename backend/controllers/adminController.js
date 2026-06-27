const User = require('../models/User');
const Report = require('../models/Report');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all content reports
// @route   GET /api/admin/reports
// @access  Private/Admin
const getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'username fullName profilePic')
      .populate('reportedUser', 'username fullName profilePic')
      .populate({
        path: 'post',
        populate: { path: 'user', select: 'username fullName' }
      })
      .populate({
        path: 'comment',
        populate: { path: 'user', select: 'username fullName' }
      })
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle block/unblock user
// @route   POST /api/admin/block/:id
// @access  Private/Admin
const toggleBlockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isAdmin) {
      return res.status(400).json({ message: 'Cannot block administrative accounts' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.status(200).json({
      message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`,
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Resolve a report
// @route   PUT /api/admin/reports/:id
// @access  Private/Admin
const resolveReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = 'resolved';
    await report.save();

    res.status(200).json({ message: 'Report marked as resolved', report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin delete post
// @route   DELETE /api/admin/posts/:id
// @access  Private/Admin
const deletePostAdmin = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    await Post.deleteOne({ _id: post._id });
    await Comment.deleteMany({ post: post._id });
    await Notification.deleteMany({ post: post._id });
    await Report.deleteMany({ post: post._id });

    await User.updateMany(
      { savedPosts: post._id },
      { $pull: { savedPosts: post._id } }
    );

    res.status(200).json({ message: 'Post removed by administrator' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin delete comment
// @route   DELETE /api/admin/comments/:id
// @access  Private/Admin
const deleteCommentAdmin = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const post = await Post.findById(comment.post);

    await Comment.deleteOne({ _id: comment._id });

    if (post) {
      post.commentsCount = Math.max(0, post.commentsCount - 1);
      await post.save();
    }

    await Notification.deleteMany({ comment: comment._id });
    await Report.deleteMany({ comment: comment._id });

    res.status(200).json({ message: 'Comment removed by administrator' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllUsers,
  getAllReports,
  toggleBlockUser,
  resolveReport,
  deletePostAdmin,
  deleteCommentAdmin
};
