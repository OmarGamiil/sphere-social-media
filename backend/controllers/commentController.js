const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

// @desc    Add a comment to a post
// @route   POST /api/comments/:postId
// @access  Private
const createComment = async (req, res) => {
  try {
    const { content } = req.body;
    const { postId } = req.params;

    if (!content) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = await Comment.create({
      post: postId,
      user: req.user._id,
      content
    });

    // Update post comments count
    post.commentsCount += 1;
    await post.save();

    // Create Notification (if comment is on someone else's post)
    if (post.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        sender: req.user._id,
        receiver: post.user,
        type: 'comment',
        post: post._id,
        comment: comment._id
      });
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate('user', 'username fullName profilePic');

    res.status(201).json(populatedComment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const post = await Post.findById(comment.post);

    // Authorization: comment creator, post creator, or admin
    const isCommentOwner = comment.user.toString() === req.user._id.toString();
    const isPostOwner = post && post.user.toString() === req.user._id.toString();
    const isAdmin = req.user.isAdmin;

    if (!isCommentOwner && !isPostOwner && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to delete this comment' });
    }

    await Comment.deleteOne({ _id: comment._id });

    // Decrement comments count on post
    if (post) {
      post.commentsCount = Math.max(0, post.commentsCount - 1);
      await post.save();
    }

    // Clean up notifications and reports
    await Notification.deleteMany({ comment: comment._id });
    await Report.deleteMany({ comment: comment._id });

    res.status(200).json({ message: 'Comment removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get comments for a post
// @route   GET /api/comments/post/:postId
// @access  Private
const getCommentsForPost = async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .populate('user', 'username fullName profilePic')
      .populate('replies.user', 'username fullName profilePic')
      .sort({ createdAt: 1 });

    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like / unlike comment
// @route   POST /api/comments/like/:id
// @access  Private
const toggleLikeComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id;
    const isLiked = comment.likes.includes(userId);

    if (isLiked) {
      comment.likes = comment.likes.filter(id => id.toString() !== userId.toString());
    } else {
      comment.likes.push(userId);
    }

    await comment.save();
    res.status(200).json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reply to a comment
// @route   POST /api/comments/reply/:commentId
// @access  Private
const replyToComment = async (req, res) => {
  try {
    const { content } = req.body;
    const { commentId } = req.params;

    if (!content) {
      return res.status(400).json({ message: 'Reply content is required' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const newReply = {
      user: req.user._id,
      content,
      likes: []
    };

    comment.replies.push(newReply);
    await comment.save();

    // Get the newly pushed reply (it will be the last item in replies list)
    const dbComment = await Comment.findById(commentId)
      .populate('user', 'username fullName profilePic')
      .populate('replies.user', 'username fullName profilePic');

    const addedReply = dbComment.replies[dbComment.replies.length - 1];

    // Notification: trigger notification if replying to someone else
    if (comment.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        sender: req.user._id,
        receiver: comment.user,
        type: 'reply',
        post: comment.post,
        comment: comment._id
      });
    }

    res.status(201).json(addedReply);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete reply
// @route   DELETE /api/comments/reply/:commentId/:replyId
// @access  Private
const deleteReply = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const reply = comment.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({ message: 'Reply not found' });
    }

    // Auth: reply owner, comment owner, post owner, admin
    const post = await Post.findById(comment.post);
    const isReplyOwner = reply.user.toString() === req.user._id.toString();
    const isCommentOwner = comment.user.toString() === req.user._id.toString();
    const isPostOwner = post && post.user.toString() === req.user._id.toString();
    const isAdmin = req.user.isAdmin;

    if (!isReplyOwner && !isCommentOwner && !isPostOwner && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to delete this reply' });
    }

    // Correct way in Mongoose to delete a subdocument:
    reply.deleteOne();
    await comment.save();

    res.status(200).json({ message: 'Reply removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Report comment
// @route   POST /api/comments/report/:id
// @access  Private
const reportComment = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: 'Reason for report is required' });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: comment.user,
      post: comment.post,
      comment: comment._id,
      reason
    });

    res.status(201).json({ message: 'Comment reported successfully', report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createComment,
  deleteComment,
  getCommentsForPost,
  toggleLikeComment,
  replyToComment,
  deleteReply,
  reportComment
};
