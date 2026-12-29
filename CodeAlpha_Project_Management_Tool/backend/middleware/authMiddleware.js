const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized. Token missing." });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Not authorized. Token invalid." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User belonging to this token no longer exists." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized. Invalid or expired token." });
  }
};

const hasProjectAccess = (project, userId) => {
  if (!project || !userId) return false;
  const uid = userId.toString();
  const ownerId = project.owner && project.owner._id ? project.owner._id.toString() : String(project.owner);
  if (ownerId === uid) return true;
  return (project.members || []).some((m) => {
    const memberId = m && m._id ? m._id.toString() : String(m);
    return memberId === uid;
  });
};

module.exports = { protect, hasProjectAccess };
