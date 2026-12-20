const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const requestLogger = require("./middleware/requestLogger");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const fileRoutes = require("./routes/files");
const healthRoutes = require("./routes/health");
const logger = require("./logger");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/files", fileRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, req, res, _next) => {
  logger.error("Request failed", { requestId: req.requestId, error: err.message, stack: err.stack });
  if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "File exceeds configured size limit" });
  if (err.message === "File type not allowed") return res.status(400).json({ message: err.message });
  res.status(500).json({ message: "Internal server error", requestId: req.requestId });
});
module.exports = app;
