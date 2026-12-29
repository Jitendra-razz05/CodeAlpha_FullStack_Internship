const mongoose = require("mongoose");
const Task = require("../models/Task");
const Project = require("../models/Project");
const Comment = require("../models/Comment");
const { hasProjectAccess } = require("../middleware/authMiddleware");

const ALLOWED_STATUSES = ["To Do", "In Progress", "Completed"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];

// @desc    Get all tasks accessible to the logged-in user across their projects
// @route   GET /api/tasks
// @access  Private
const getMyProjectsTasks = async (req, res) => {
  try {
    const { projectId, status, priority } = req.query;

    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select("_id");

    const accessibleIds = accessibleProjects.map((p) => p._id);
    const filter = { project: { $in: accessibleIds } };

    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      if (!accessibleIds.some((id) => id.toString() === projectId)) {
        return res.status(403).json({ message: "Access denied for this project." });
      }
      filter.project = projectId;
    }

    if (status && ALLOWED_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (priority && ALLOWED_PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }

    const tasks = await Task.find(filter)
      .populate("project", "name")
      .populate("assignee", "name email")
      .populate("createdBy", "name email")
      .sort({ dueDate: 1, createdAt: -1 });

    return res.status(200).json({ tasks });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch tasks.", error: error.message });
  }
};

// @desc    Get tasks for a specific project
// @route   GET /api/tasks/project/:projectId
// @access  Private (Member/Owner)
const getProjectTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (!hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const tasks = await Task.find({ project: project._id })
      .populate("assignee", "name email roleTitle")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({ tasks });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch project tasks.", error: error.message });
  }
};

// @desc    Create a task inside a project
// @route   POST /api/tasks/project/:projectId
// @access  Private (Member/Owner)
const createTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { title, description, status, priority, dueDate, assignee } = req.body;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (!hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied. Only project members can create tasks." });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Task title is required." });
    }

    const taskStatus = status && ALLOWED_STATUSES.includes(status) ? status : "To Do";
    const taskPriority = priority && ALLOWED_PRIORITIES.includes(priority) ? priority : "Medium";

    let validAssignee = null;
    if (assignee) {
      if (!mongoose.Types.ObjectId.isValid(assignee) || !hasProjectAccess(project, assignee)) {
        return res.status(400).json({ message: "Assignee must be a member of this project." });
      }
      validAssignee = assignee;
    }

    const task = await Task.create({
      project: project._id,
      title: String(title).trim(),
      description: description ? String(description).trim() : "",
      status: taskStatus,
      priority: taskPriority,
      dueDate: dueDate ? new Date(dueDate) : null,
      assignee: validAssignee,
      createdBy: req.user._id,
    });

    await task.populate("assignee", "name email roleTitle");
    await task.populate("createdBy", "name email");

    return res.status(201).json({ message: "Task created successfully.", task });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create task.", error: error.message });
  }
};

// @desc    Update task fields
// @route   PUT /api/tasks/:id
// @access  Private (Member/Owner)
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const project = await Project.findById(task.project);
    if (!project || !hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const { title, description, status, priority, dueDate, assignee } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: "Task title cannot be empty." });
      }
      task.title = String(title).trim();
    }
    if (description !== undefined) {
      task.description = String(description).trim();
    }
    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status value." });
      }
      task.status = status;
    }
    if (priority !== undefined) {
      if (!ALLOWED_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: "Invalid priority value." });
      }
      task.priority = priority;
    }
    if (dueDate !== undefined) {
      task.dueDate = dueDate ? new Date(dueDate) : null;
    }
    if (assignee !== undefined) {
      if (!assignee) {
        task.assignee = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(assignee) || !hasProjectAccess(project, assignee)) {
          return res.status(400).json({ message: "Assignee must be a member of this project." });
        }
        task.assignee = assignee;
      }
    }

    await task.save();
    await task.populate("assignee", "name email roleTitle");
    await task.populate("createdBy", "name email");

    return res.status(200).json({ message: "Task updated successfully.", task });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update task.", error: error.message });
  }
};

// @desc    Delete task and its comments
// @route   DELETE /api/tasks/:id
// @access  Private (Member/Owner)
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const project = await Project.findById(task.project);
    if (!project || !hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }

    await Comment.deleteMany({ task: task._id });
    await task.deleteOne();

    return res.status(200).json({ message: "Task deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete task.", error: error.message });
  }
};

module.exports = {
  getMyProjectsTasks,
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
};
