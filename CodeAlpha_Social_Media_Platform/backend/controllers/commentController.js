const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");

// @desc    Get comments for a post
// @route   GET /api/comments/post/:postId
// @access  Private
const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const comments = await Comment.find({ post: postId })
      .populate("author", "name username avatarUrl")
      .sort({ createdAt: 1 });

    return res.status(200).json({ comments });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch comments.", error: error.message });
  }
};

// @desc    Add a comment to a post
// @route   POST /api/comments/post/:postId
// @access  Private
const addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { text } = req.body;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: "Comment text is required." });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const comment = await Comment.create({
      post: post._id,
      author: req.user._id,
      text: String(text).trim(),
    });

    await comment.populate("author", "name username avatarUrl");

    return res.status(201).json({
      message: "Comment added.",
      comment,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to add comment.", error: error.message });
  }
};

// @desc    Delete own comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid comment ID." });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own comments." });
    }

    await comment.deleteOne();
    return res.status(200).json({ message: "Comment deleted." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete comment.", error: error.message });
  }
};

module.exports = {
  getCommentsByPost,
  addComment,
  deleteComment,
};
