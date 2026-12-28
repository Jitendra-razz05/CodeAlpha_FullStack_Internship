const express = require("express");
const {
  getCommentsByPost,
  addComment,
  deleteComment,
} = require("../controllers/commentController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/post/:postId", getCommentsByPost);
router.post("/post/:postId", addComment);
router.delete("/:id", deleteComment);

module.exports = router;
