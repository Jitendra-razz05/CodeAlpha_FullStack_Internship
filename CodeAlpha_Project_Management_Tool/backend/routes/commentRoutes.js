const express = require("express");
const {
  getTaskComments,
  addTaskComment,
  deleteTaskComment,
} = require("../controllers/commentController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/task/:taskId", getTaskComments);
router.post("/task/:taskId", addTaskComment);
router.delete("/:id", deleteTaskComment);

module.exports = router;
