
const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db/pool");
const logger = require("../logger");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

// Admin can see only users belonging to their own account.
router.get("/", requireAdmin, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         u.id, u.name, u.email, u.role, u.created_at,
         COUNT(f.id)::int AS file_count
       FROM app_users u
       LEFT JOIN user_files f ON f.user_id = u.id
       WHERE u.account_id = $1
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
      [req.user.accountId]
    );

    res.json({ users: result.rows });
  } catch (err) {
    next(err);
  }
});

// Admin creates users inside their own account.
router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (password.length < 10) {
      return res.status(400).json({
        message: "Password must be at least 10 characters"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO app_users
       (name, email, password_hash, role, account_id, created_by)
       VALUES ($1, $2, $3, 'user', $4, $5)
       RETURNING id, name, email, role, account_id, created_at`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        passwordHash,
        req.user.accountId,
        req.user.id
      ]
    );

    logger.info("Account user created", {
      createdUserId: result.rows[0].id,
      actorId: req.user.id,
      accountId: req.user.accountId
    });

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Email is already registered"
      });
    }
    next(err);
  }
});

// Admin can view users in their account; normal users can view themselves.
router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, account_id, created_at
       FROM app_users
       WHERE id = $1 AND account_id = $2`,
      [req.params.id, req.user.accountId]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (
      req.user.role !== "admin" &&
      String(req.user.id) !== String(user.id)
    ) {
      return res.status(403).json({ message: "Not allowed" });
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
