const mongoose = require("mongoose");
const Post = require("../models/Post");
const Comment = require("../models/Comment");

// @desc    Get all posts or following feed
// @route   GET /api/posts
// @access  Private
const getPosts = async (req, res) => {
  try {
    const { feed } = req.query;
    const filter = {};

    if (feed === "following") {
      const followingIds = [...(req.user.following || []), req.user._id];
      filter.author = { $in: followingIds };
    }

    const posts = await Post.find(filter)
      .populate("author", "name username avatarUrl")
      .sort({ createdAt: -1 });

    const postIds = posts.map((p) => p._id);
    const comments = await Comment.find({ post: { $in: postIds } })
      .populate("author", "name username avatarUrl")
      .sort({ createdAt: 1 });

    const commentsByPost = {};
    for (const comment of comments) {
      const key = comment.post.toString();
      if (!commentsByPost[key]) commentsByPost[key] = [];
      commentsByPost[key].push(comment);
    }

    const enrichedPosts = posts.map((post) => ({
      ...post.toObject(),
      comments: commentsByPost[post._id.toString()] || [],
    }));

    return res.status(200).json({ posts: enrichedPosts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch posts.", error: error.message });
  }
};

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res) => {
  try {
    const { content, imageUrl } = req.body;

    if (!content || !String(content).trim()) {
      return res.status(400).json({ message: "Post content cannot be empty." });
    }

    const post = await Post.create({
      author: req.user._id,
      content: String(content).trim(),
      imageUrl: imageUrl ? String(imageUrl).trim() : "",
    });

    await post.populate("author", "name username avatarUrl");

    return res.status(201).json({
      message: "Post created successfully.",
      post: { ...post.toObject(), comments: [] },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create post.", error: error.message });
  }
};

// @desc    Edit own post
// @route   PUT /api/posts/:id
// @access  Private
const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, imageUrl } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only edit your own posts." });
    }

    if (content !== undefined) {
      if (!String(content).trim()) {
        return res.status(400).json({ message: "Post content cannot be empty." });
      }
      post.content = String(content).trim();
    }

    if (imageUrl !== undefined) {
      post.imageUrl = String(imageUrl).trim();
    }

    await post.save();
    await post.populate("author", "name username avatarUrl");

    return res.status(200).json({ message: "Post updated successfully.", post });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update post.", error: error.message });
  }
};

// @desc    Delete own post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own posts." });
    }

    await Comment.deleteMany({ post: post._id });
    await post.deleteOne();

    return res.status(200).json({ message: "Post deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete post.", error: error.message });
  }
};

// @desc    Like a post
// @route   POST /api/posts/:id/like
// @access  Private
const likePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findByIdAndUpdate(
      id,
      { $addToSet: { likes: req.user._id } },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    return res.status(200).json({
      message: "Post liked.",
      likes: post.likes,
      likesCount: post.likes.length,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to like post.", error: error.message });
  }
};

// @desc    Unlike a post
// @route   POST /api/posts/:id/unlike
// @access  Private
const unlikePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findByIdAndUpdate(
      id,
      { $pull: { likes: req.user._id } },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    return res.status(200).json({
      message: "Post unliked.",
      likes: post.likes,
      likesCount: post.likes.length,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to unlike post.", error: error.message });
  }
};

module.exports = {
  getPosts,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
};
