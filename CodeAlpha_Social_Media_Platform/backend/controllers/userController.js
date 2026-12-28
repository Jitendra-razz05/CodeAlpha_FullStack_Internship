const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// @desc    Discover/search users
// @route   GET /api/users
// @access  Private
const getUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: regex }, { username: regex }];
    }

    const users = await User.find(filter)
      .select("name username bio avatarUrl followers following")
      .sort({ createdAt: -1 })
      .limit(30);

    return res.status(200).json({ users });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch users.", error: error.message });
  }
};

// @desc    Get user profile by ID (with followers, following, and posts)
// @route   GET /api/users/:id
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findById(id)
      .select("-password")
      .populate("followers", "name username avatarUrl bio")
      .populate("following", "name username avatarUrl bio");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const posts = await Post.find({ author: user._id })
      .populate("author", "name username avatarUrl")
      .sort({ createdAt: -1 });

    const postIds = posts.map((p) => p._id);
    const comments = await Comment.find({ post: { $in: postIds } })
      .populate("author", "name username avatarUrl")
      .sort({ createdAt: 1 });

    const commentsByPost = {};
    for (const c of comments) {
      const key = c.post.toString();
      if (!commentsByPost[key]) commentsByPost[key] = [];
      commentsByPost[key].push(c);
    }

    const enrichedPosts = posts.map((post) => ({
      ...post.toObject(),
      comments: commentsByPost[post._id.toString()] || [],
    }));

    return res.status(200).json({ user, posts: enrichedPosts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load user profile.", error: error.message });
  }
};

// @desc    Edit current user's profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { name, bio, avatarUrl } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        return res.status(400).json({ message: "Name must be at least 2 characters." });
      }
      user.name = String(name).trim();
    }

    if (bio !== undefined) {
      user.bio = String(bio).trim().slice(0, 280);
    }

    if (avatarUrl !== undefined) {
      user.avatarUrl = String(avatarUrl).trim();
    }

    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        followers: user.followers,
        following: user.following,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update profile.", error: error.message });
  }
};

// @desc    Follow a user
// @route   POST /api/users/:id/follow
// @access  Private
const followUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot follow yourself." });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: targetUser._id } });
    const updatedTarget = await User.findByIdAndUpdate(
      targetUser._id,
      { $addToSet: { followers: req.user._id } },
      { new: true }
    ).select("-password");

    return res.status(200).json({
      message: `You are now following @${targetUser.username}.`,
      followersCount: updatedTarget.followers.length,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to follow user.", error: error.message });
  }
};

// @desc    Unfollow a user
// @route   POST /api/users/:id/unfollow
// @access  Private
const unfollowUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot unfollow yourself." });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    await User.findByIdAndUpdate(req.user._id, { $pull: { following: targetUser._id } });
    const updatedTarget = await User.findByIdAndUpdate(
      targetUser._id,
      { $pull: { followers: req.user._id } },
      { new: true }
    ).select("-password");

    return res.status(200).json({
      message: `Unfollowed @${targetUser.username}.`,
      followersCount: updatedTarget.followers.length,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to unfollow user.", error: error.message });
  }
};

// @desc    Get followers of a user
// @route   GET /api/users/:id/followers
// @access  Private
const getFollowers = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findById(id).populate("followers", "name username avatarUrl bio");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json({ followers: user.followers });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch followers.", error: error.message });
  }
};

// @desc    Get following list of a user
// @route   GET /api/users/:id/following
// @access  Private
const getFollowing = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findById(id).populate("following", "name username avatarUrl bio");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json({ following: user.following });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch following.", error: error.message });
  }
};

module.exports = {
  getUsers,
  getUserProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
};
