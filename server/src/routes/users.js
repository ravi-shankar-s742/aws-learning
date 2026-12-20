const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db/pool");
const logger = require("../logger");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT u.id,u.name,u.email,u.role,u.created_at,
             COUNT(f.id)::int AS file_count
      FROM app_users u LEFT JOIN user_files f ON f.user_id=u.id
      GROUP BY u.id ORDER BY u.created_at DESC
    `);
    res.json({ users: result.rows });
  } catch (err) { next(err); }
});

router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const { name, email, password, role = "user" } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 10) return res.status(400).json({ message: "Password must be at least 10 characters" });
    if (!["user", "admin"].includes(role)) return res.status(400).json({ message: "Invalid role" });
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO app_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role,created_at",
      [name.trim(), email.trim().toLowerCase(), hash, role]
    );
    logger.info("User created by administrator", { createdUserId: result.rows[0].id, actorId: req.user.id });
    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ message: "Email is already registered" });
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id,name,email,role,created_at FROM app_users WHERE id=$1", [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ message: "User not found" });
    res.json({ user: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
