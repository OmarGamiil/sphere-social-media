const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const Report = require('../models/Report');
const { uploadToCloudinary } = require('../config/cloudinary');

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res) => {
  try {
    const { content } = req.body;
    let imageUrls = [];

    // Process multiple image uploads
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const url = await uploadToCloudinary(file.buffer, file.mimetype);
        imageUrls.push(url);
      }
    }

    if (!content && imageUrls.length === 0) {
      return res.status(400).json({ message: 'Post content or image is required' });
    }

    const post = await Post.create({
      user: req.user._id,
      content,
      images: imageUrls
    });

    const populatedPost = await Post.findById(post._id)
      .populate('user', 'username fullName profilePic bio')
      .populate('likes', 'username fullName profilePic');

    res.status(201).json(populatedPost);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check ownership or Admin status
    if (post.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
      return res.status(401).json({ message: 'User not authorized to delete this post' });
    }

    // Use deleteOne instead of remove
    await Post.deleteOne({ _id: post._id });
    
    // Clean up related comments and notifications
    await Comment.deleteMany({ post: post._id });
    await Notification.deleteMany({ post: post._id });
    await Report.deleteMany({ post: post._id });

    // Clean up user saves
    await User.updateMany(
      { savedPosts: post._id },
      { $pull: { savedPosts: post._id } }
    );

    res.status(200).json({ message: 'Post removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single post
// @route   GET /api/posts/:id
// @access  Private
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('user', 'username fullName profilePic bio')
      .populate('likes', 'username fullName profilePic');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.status(200).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get infinite-scrolling feed posts (user follows + own + popular)
// @route   GET /api/posts
// @access  Private
const getFeedPosts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const skip = parseInt(req.query.skip) || 0;

    // Standard feed query: return posts by followed users and the user themselves, 
    // or just return all posts if feed is empty for a rich user experience
    const following = req.user.following || [];
    const feedQuery = {
      user: { $in: [...following, req.user._id] }
    };

    let posts = await Post.find(feedQuery)
      .populate('user', 'username fullName profilePic bio')
      .populate('likes', 'username fullName profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Fallback: If no posts in follow network, show all posts to prevent a blank feed
    if (posts.length === 0 && skip === 0) {
      posts = await Post.find()
        .populate('user', 'username fullName profilePic bio')
        .populate('likes', 'username fullName profilePic')
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    res.status(200).json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like / unlike post
// @route   POST /api/posts/like/:id
// @access  Private
const toggleLikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id;
    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      // Unlike
      post.likes = post.likes.filter(id => id.toString() !== userId.toString());
      await post.save();
      res.status(200).json({ message: 'Post unliked successfully', likes: post.likes });
    } else {
      // Like
      post.likes.push(userId);
      await post.save();

      // Create notification (if liking someone else's post)
      if (post.user.toString() !== userId.toString()) {
        await Notification.create({
          sender: userId,
          receiver: post.user,
          type: 'like',
          post: post._id
        });
      }

      res.status(200).json({ message: 'Post liked successfully', likes: post.likes });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Repost post
// @route   POST /api/posts/repost/:id
// @access  Private
const toggleRepostPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id;
    const isReposted = post.reposts.includes(userId);

    if (isReposted) {
      post.reposts = post.reposts.filter(id => id.toString() !== userId.toString());
      post.sharesCount = Math.max(0, post.sharesCount - 1);
      await post.save();
      res.status(200).json({ message: 'Repost removed successfully', reposts: post.reposts, sharesCount: post.sharesCount });
    } else {
      post.reposts.push(userId);
      post.sharesCount += 1;
      await post.save();

      // Create notification
      if (post.user.toString() !== userId.toString()) {
        await Notification.create({
          sender: userId,
          receiver: post.user,
          type: 'repost',
          post: post._id
        });
      }

      res.status(200).json({ message: 'Post reposted successfully', reposts: post.reposts, sharesCount: post.sharesCount });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Bookmark / save post
// @route   POST /api/posts/save/:id
// @access  Private
const toggleSavePost = async (req, res) => {
  try {
    const userId = req.user._id;
    const postId = req.params.id;

    const user = await User.findById(userId);
    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isSaved = user.savedPosts.includes(postId);

    if (isSaved) {
      user.savedPosts = user.savedPosts.filter(id => id.toString() !== postId.toString());
      await user.save();
      res.status(200).json({ message: 'Post removed from saved list', savedPosts: user.savedPosts });
    } else {
      user.savedPosts.push(postId);
      await user.save();
      res.status(200).json({ message: 'Post saved successfully', savedPosts: user.savedPosts });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user posts
// @route   GET /api/posts/user/:username
// @access  Private
const getUserPosts = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ user: user._id })
      .populate('user', 'username fullName profilePic bio')
      .populate('likes', 'username fullName profilePic')
      .sort({ createdAt: -1 });

    res.status(200).json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user saved posts
// @route   GET /api/posts/saved
// @access  Private
const getSavedPosts = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedPosts',
      populate: {
        path: 'user',
        select: 'username fullName profilePic bio'
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Sort by most recently bookmarked (savedPosts is an array, we reverse it to act as newest first)
    const saved = [...user.savedPosts].reverse();

    res.status(200).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Search posts by hashtags or text
// @route   GET /api/posts/search
// @access  Private
const searchPosts = async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(200).json([]);

  try {
    const regex = new RegExp(q, 'i');
    const posts = await Post.find({ content: regex })
      .populate('user', 'username fullName profilePic bio')
      .populate('likes', 'username fullName profilePic')
      .sort({ createdAt: -1 });

    res.status(200).json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get trending hashtags
// @route   GET /api/posts/trending
// @access  Private
const getTrendingHashtags = async (req, res) => {
  try {
    const posts = await Post.find({ content: /#/ }).select('content');
    const hashtagMap = {};

    posts.forEach(post => {
      const hashtags = post.content.match(/#\w+/g);
      if (hashtags) {
        hashtags.forEach(tag => {
          const cleanTag = tag.toLowerCase();
          hashtagMap[cleanTag] = (hashtagMap[cleanTag] || 0) + 1;
        });
      }
    });

    const sortedHashtags = Object.keys(hashtagMap)
      .map(tag => ({ tag, count: hashtagMap[tag] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.status(200).json(sortedHashtags);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Report a post
// @route   POST /api/posts/report/:id
// @access  Private
const reportPost = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: 'Reason for report is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: post.user,
      post: post._id,
      reason
    });

    res.status(201).json({ message: 'Post reported successfully', report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};
