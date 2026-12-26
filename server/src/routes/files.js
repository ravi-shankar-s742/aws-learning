
const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const pool = require("../db/pool");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { uploadDir, maxFileSize } = require("../config");
const logger = require("../logger");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) =>
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});

const upload = multer({
  storage,
  limits: { fileSize: maxFileSize, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set([
      "application/pdf",
      "image/png",
      "image/jpeg",
      "text/plain",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]);

    if (!allowed.has(file.mimetype)) {
      return cb(new Error("File type not allowed"));
    }

    cb(null, true);
  }
});

const router = express.Router();
router.use(authenticate);

// Only an admin can upload files, and only to users in their account.
router.post(
  "/users/:userId",
  requireAdmin,
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Please select a file" });
      }

      const user = await pool.query(
        `SELECT id FROM app_users
         WHERE id = $1 AND account_id = $2`,
        [req.params.userId, req.user.accountId]
      );

      if (!user.rows[0]) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: "User not found" });
      }

      const result = await pool.query(
        `INSERT INTO user_files
         (user_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, user_id, original_name, mime_type, size_bytes, created_at`,
        [
          req.params.userId,
          req.file.originalname,
          req.file.filename,
          req.file.mimetype,
          req.file.size
        ]
      );

      logger.info("File uploaded", {
        fileId: result.rows[0].id,
        userId: req.params.userId,
        accountId: req.user.accountId,
        sizeBytes: req.file.size
      });

      res.status(201).json({ file: result.rows[0] });
    } catch (err) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      next(err);
    }
  }
);

// Admin can view files of users in their account.
// Normal users can view only their own files.
router.get("/users/:userId", async (req, res, next) => {
  try {
    const targetUser = await pool.query(
      `SELECT id FROM app_users
       WHERE id = $1 AND account_id = $2`,
      [req.params.userId, req.user.accountId]
    );

    if (!targetUser.rows[0]) {
      return res.status(404).json({ message: "User not found" });
    }

    if (
      req.user.role !== "admin" &&
      String(req.user.id) !== String(req.params.userId)
    ) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const result = await pool.query(
      `SELECT id, user_id, original_name, mime_type, size_bytes, created_at
       FROM user_files
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.params.userId]
    );

    res.json({ files: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
