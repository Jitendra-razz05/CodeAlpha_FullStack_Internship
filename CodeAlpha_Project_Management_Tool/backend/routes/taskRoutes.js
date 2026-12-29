const express = require("express");
const {
  getMyProjectsTasks,
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
} = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getMyProjectsTasks);
router.get("/project/:projectId", getProjectTasks);
router.post("/project/:projectId", createTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

module.exports = router;
