const User = require('../models/User');
const Notification = require('../models/Notification');
const { uploadToCloudinary } = require('../config/cloudinary');

// @desc    Get user profile by username
// @route   GET /api/users/profile/:username
// @access  Public
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() })
      .select('-password')
      .populate('followers', 'username fullName profilePic bio')
      .populate('following', 'username fullName profilePic bio');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { fullName, bio } = req.body;

    if (fullName) user.fullName = fullName;
    user.bio = bio !== undefined ? bio : user.bio;

    // Handle files upload via Cloudinary helper
    if (req.files) {
      if (req.files.profilePic && req.files.profilePic[0]) {
        const file = req.files.profilePic[0];
        const profilePicUrl = await uploadToCloudinary(file.buffer, file.mimetype);
        user.profilePic = profilePicUrl;
      }
      if (req.files.coverPhoto && req.files.coverPhoto[0]) {
        const file = req.files.coverPhoto[0];
        const coverPhotoUrl = await uploadToCloudinary(file.buffer, file.mimetype);
        user.coverPhoto = coverPhotoUrl;
      }
    }

    const updatedUser = await user.save();
    // Return user object without password
    const returnedUser = await User.findById(updatedUser._id).select('-password');

    res.status(200).json(returnedUser);
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Follow/Unfollow user
// @route   POST /api/users/follow/:id
// @access  Private
const followUnfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    if (targetUserId.toString() === currentUserId.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isFollowing = currentUser.following.includes(targetUserId);

    if (isFollowing) {
      // Unfollow
      currentUser.following = currentUser.following.filter(id => id.toString() !== targetUserId.toString());
      targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId.toString());
      await currentUser.save();
      await targetUser.save();
      res.status(200).json({ message: 'User unfollowed successfully', following: currentUser.following });
    } else {
      // Follow
      currentUser.following.push(targetUserId);
      targetUser.followers.push(currentUserId);
      await currentUser.save();
      await targetUser.save();

      // Create notification
      await Notification.create({
        sender: currentUserId,
        receiver: targetUserId,
        type: 'follow'
      });

      res.status(200).json({ message: 'User followed successfully', following: currentUser.following });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Search users by name or username
// @route   GET /api/users/search
// @access  Private
const searchUsers = async (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(200).json([]);
  }

  try {
    const searchRegex = new RegExp(q, 'i');
    const users = await User.find({
      $and: [
        {
          $or: [
            { username: searchRegex },
            { fullName: searchRegex }
          ]
        },
        { _id: { $ne: req.user._id } }, // Exclude self
        { isBlocked: false }
      ]
    })
    .select('username fullName profilePic bio followers')
    .limit(20);

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Suggest users to follow
// @route   GET /api/users/suggested
// @access  Private
const suggestUsers = async (req, res) => {
  try {
    const followedIds = req.user.following || [];
    // Select 5 users that current user doesn't follow, and is not current user
    const suggestions = await User.find({
      $and: [
        { _id: { $nin: [...followedIds, req.user._id] } },
        { isBlocked: false }
      ]
    })
    .select('username fullName profilePic bio')
    .limit(5);

    res.status(200).json(suggestions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  followUnfollowUser,
  searchUsers,
  suggestUsers
};
