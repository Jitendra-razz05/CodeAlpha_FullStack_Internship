const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { hasProjectAccess } = require("../middleware/authMiddleware");

// @desc    Get comments for a task
// @route   GET /api/comments/task/:taskId
// @access  Private (Project member)
const getTaskComments = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const project = await Project.findById(task.project);
    if (!project || !hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const comments = await Comment.find({ task: task._id })
      .populate("author", "name email roleTitle")
      .sort({ createdAt: 1 });

    return res.status(200).json({ comments });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load task comments.", error: error.message });
  }
};

// @desc    Add a comment to a task
// @route   POST /api/comments/task/:taskId
// @access  Private (Project member)
const addTaskComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { text } = req.body;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: "Comment text is required." });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const project = await Project.findById(task.project);
    if (!project || !hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const comment = await Comment.create({
      task: task._id,
      author: req.user._id,
      text: String(text).trim(),
    });

    await comment.populate("author", "name email roleTitle");

    return res.status(201).json({ message: "Comment added.", comment });
  } catch (error) {
    return res.status(500).json({ message: "Failed to add comment.", error: error.message });
  }
};

// @desc    Delete own comment
// @route   DELETE /api/comments/:id
// @access  Private (Comment author)
const deleteTaskComment = async (req, res) => {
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
  getTaskComments,
  addTaskComment,
  deleteTaskComment,
};
