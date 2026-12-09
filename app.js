import express from "express";
import cors from "cors";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import logger from "./middleware/logger.js";
import chatRoutes from "./gemini.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());

const middleware = (req, res, next) => {
  console.log("URL METHOD ", req.url);
  console.log("URL  :", req.originalUrl);
  next();
};

app.use(middleware);
app.use(logger);

app.get("/", (req, res) => {
  res.send("PulseWorks API is running");
});

app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/chat", chatRoutes);

app.use((err, req, res, next) => {
  console.error(err);

  res.status(400).json({
    message: err.message || "Something went wrong",
  });
});

export default app;
