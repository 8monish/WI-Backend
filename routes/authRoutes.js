import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const router = express.Router();
const emailIsValid = (email) =>
  typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  age: user.age,
  role: user.role,
});

router.post("/register", async (req, res) => {
  const { name, email, password, age } = req.body ?? {};
  const validAge = age !== null && age !== "" && Number.isFinite(Number(age)) && Number(age) >= 0;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !emailIsValid(email) ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !validAge
  ) {
    return res.status(400).json({ message: "Enter a name, valid email, age, and password" });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      age: Number(age),
      passwordHash: await bcrypt.hash(password, 12),
    });

    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    console.error(error);
    return res.status(500).json({ message: "Could not register user" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!emailIsValid(email) || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Enter a valid email and password" });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Authentication is not configured" });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const account = publicUser(user);
    const token = jwt.sign({ sub: account.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
    return res.json({ token, user: account });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not log in" });
  }
});

export default router;
