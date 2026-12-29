const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
const User = require("../models/User");
const { hasProjectAccess } = require("../middleware/authMiddleware");

// @desc    Get all projects where user is owner or member
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .populate("owner", "name email roleTitle")
      .populate("members", "name email roleTitle")
      .sort({ createdAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const tasks = await Task.find({ project: { $in: projectIds } }).select("project status");

    const statsMap = {};
    for (const t of tasks) {
      const pid = t.project.toString();
      if (!statsMap[pid]) statsMap[pid] = { total: 0, completed: 0 };
      statsMap[pid].total += 1;
      if (t.status === "Completed") statsMap[pid].completed += 1;
    }

    const enriched = projects.map((p) => ({
      ...p.toObject(),
      taskStats: statsMap[p._id.toString()] || { total: 0, completed: 0 },
    }));

    return res.status(200).json({ projects: enriched });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch projects.", error: error.message });
  }
};

// @desc    Create a new group project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Project name is required." });
    }

    const project = await Project.create({
      name: String(name).trim(),
      description: description ? String(description).trim() : "",
      owner: req.user._id,
      members: [req.user._id],
    });

    await project.populate("owner", "name email roleTitle");
    await project.populate("members", "name email roleTitle");

    return res.status(201).json({
      message: "Project created successfully.",
      project,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create project.", error: error.message });
  }
};

// @desc    Get single project details with tasks
// @route   GET /api/projects/:id
// @access  Private (Member/Owner)
const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const project = await Project.findById(id)
      .populate("owner", "name email roleTitle")
      .populate("members", "name email roleTitle");

    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (!hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied. You are not a member of this project." });
    }

    const tasks = await Task.find({ project: project._id })
      .populate("assignee", "name email roleTitle")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({ project, tasks });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch project details.", error: error.message });
  }
};

// @desc    Update project (Owner only)
// @route   PUT /api/projects/:id
// @access  Private (Owner)
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the project owner can edit this project." });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Project name cannot be empty." });
      }
      project.name = String(name).trim();
    }

    if (description !== undefined) {
      project.description = String(description).trim();
    }

    await project.save();
    await project.populate("owner", "name email roleTitle");
    await project.populate("members", "name email roleTitle");

    return res.status(200).json({ message: "Project updated successfully.", project });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update project.", error: error.message });
  }
};

// @desc    Delete project and its tasks/comments (Owner only)
// @route   DELETE /api/projects/:id
// @access  Private (Owner)
const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the project owner can delete this project." });
    }

    const tasks = await Task.find({ project: project._id }).select("_id");
    const taskIds = tasks.map((t) => t._id);

    if (taskIds.length) {
      await Comment.deleteMany({ task: { $in: taskIds } });
      await Task.deleteMany({ project: project._id });
    }

    await project.deleteOne();
    return res.status(200).json({ message: "Project and related tasks deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete project.", error: error.message });
  }
};

// @desc    Add a team member by email (Owner only)
// @route   POST /api/projects/:id/members
// @access  Private (Owner)
const addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    if (!email || !String(email).trim()) {
      return res.status(400).json({ message: "Member email is required." });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the project owner can add team members." });
    }

    const memberUser = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!memberUser) {
      return res.status(404).json({ message: "No registered user found with that email." });
    }

    if (project.members.some((m) => m.toString() === memberUser._id.toString())) {
      return res.status(400).json({ message: "User is already a member of this project." });
    }

    project.members.push(memberUser._id);
    await project.save();
    await project.populate("owner", "name email roleTitle");
    await project.populate("members", "name email roleTitle");

    return res.status(200).json({
      message: `${memberUser.name} added to the project.`,
      project,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to add team member.", error: error.message });
  }
};

// @desc    Remove a team member (Owner only)
// @route   DELETE /api/projects/:id/members/:userId
// @access  Private (Owner)
const removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid project or user ID." });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the project owner can remove team members." });
    }

    if (project.owner.toString() === userId) {
      return res.status(400).json({ message: "Cannot remove the project owner." });
    }

    project.members = project.members.filter((m) => m.toString() !== userId);
    await project.save();

    // Unassign tasks assigned to the removed member in this project
    await Task.updateMany({ project: project._id, assignee: userId }, { $set: { assignee: null } });

    await project.populate("owner", "name email roleTitle");
    await project.populate("members", "name email roleTitle");

    return res.status(200).json({
      message: "Team member removed.",
      project,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to remove member.", error: error.message });
  }
};

module.exports = {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
};
