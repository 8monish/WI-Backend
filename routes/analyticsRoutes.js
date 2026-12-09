import express from "express";
import User from "../models/userModel.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

router.get("/", authenticate, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Only admin can view analytics" });
  }

  try {
    const roleCounts = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]);
    const usersByRole = { admin: 0, student: 0 };
    for (const { _id, count } of roleCounts) {
      if (_id in usersByRole) usersByRole[_id] = count;
    }
    const totalUsers = Object.values(usersByRole).reduce((total, count) => total + count, 0);

    return res.status(200).json({ totalUsers, usersByRole });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

export default router;
