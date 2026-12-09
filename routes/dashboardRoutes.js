import express from "express";
import User from "../models/userModel.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

router.get("/", authenticate, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    return res.status(200).json({
      user: {
        id: req.user._id.toString(),
        name: req.user.name,
        email: req.user.email,
        age: req.user.age,
        role: req.user.role,
      },
      totalUsers,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

export default router;
